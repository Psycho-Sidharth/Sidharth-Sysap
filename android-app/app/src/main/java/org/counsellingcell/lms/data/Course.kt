package org.counsellingcell.lms.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class Module(val n: Int, val title: String, val hours: Int, val overview: String)

data class Page(
    val id: String,
    val module: Int,          // 0 = course-level document
    val group: String,        // Overview, Lessons, Practice, Assessment, Mentorship, Handouts, References, Course
    val title: String,
    val path: String,
    val markdown: String,
)

data class Slide(val title: String, val bullets: List<String>, val notes: String)

data class Question(
    val module: Int,
    val question: String,
    val options: List<String>,
    val answer: Int,
    val feedback: List<String>,
    val explanation: String,
)

class Course(
    val modules: List<Module>,
    val pages: List<Page>,
    val explainers: Map<String, List<Slide>>,
    val quizzes: Map<Int, List<Question>>,
    val videos: Map<String, String>,
) {
    private val byId = pages.associateBy { it.id }
    private val byPath = pages.associateBy { it.path }

    fun page(id: String): Page? = byId[id]
    fun pagesOf(module: Int): List<Page> = pages.filter { it.module == module }
    fun lessonsOf(module: Int): List<Page> = pages.filter { it.module == module && it.group == "Lessons" }
    val allLessons: List<Page> get() = pages.filter { it.group == "Lessons" }

    /** Resolve a relative Markdown link (e.g. "../module-04-depression-anxiety/README.md#x") from a page. */
    fun resolveLink(from: Page, href: String): Pair<Page, String?>? {
        if (href.matches(Regex("^[a-zA-Z]+:.*"))) return null
        val file = href.substringBefore('#')
        val frag = href.substringAfter('#', "").ifEmpty { null }
        if (file.isEmpty()) return null
        val parts = from.path.split('/').dropLast(1).toMutableList()
        for (p in file.split('/')) when (p) {
            ".." -> if (parts.isNotEmpty()) parts.removeAt(parts.lastIndex)
            ".", "" -> {}
            else -> parts.add(p)
        }
        val key = parts.joinToString("/")
        val target = byPath[key] ?: byPath["$key/README.md"] ?: return null
        return target to frag
    }

    fun search(q: String): List<Page> {
        val s = q.trim().lowercase()
        if (s.length < 2) return emptyList()
        return pages.filter { it.title.lowercase().contains(s) }.plus(
            pages.filter { !it.title.lowercase().contains(s) && it.markdown.lowercase().contains(s) }
        )
    }

    companion object {
        fun load(context: Context): Course {
            val text = context.assets.open("course.json").bufferedReader().use { it.readText() }
            val videos = runCatching { context.assets.open("videos.json").bufferedReader().use { it.readText() } }.getOrNull()
            return parse(text, videos)
        }

        /** Builds the course from the text of course.json and, optionally, videos.json. */
        fun parse(text: String, videosText: String? = null): Course {
            val root = JSONObject(text)

            val modules = root.getJSONArray("modules").objects().map {
                Module(it.getInt("n"), it.getString("title"), it.getInt("hours"), it.optString("overview"))
            }
            val pages = root.getJSONArray("pages").objects().map {
                Page(
                    id = it.getString("id"), module = it.getInt("mod"), group = it.getString("group"),
                    title = it.getString("title"), path = it.getString("path"), markdown = it.getString("md"),
                )
            }
            val ex = root.getJSONObject("explainers")
            val explainers = ex.keys().asSequence().associateWith { key ->
                ex.getJSONArray(key).objects().map { s ->
                    Slide(s.getString("title"), s.getJSONArray("bullets").strings(), s.optString("notes"))
                }
            }
            val qz = root.getJSONObject("quizzes")
            val quizzes = qz.keys().asSequence().associate { key ->
                val m = key.toInt()
                m to qz.getJSONArray(key).objects().map { q ->
                    Question(
                        module = m, question = q.getString("question"),
                        options = q.getJSONArray("options").strings(), answer = q.getInt("answer"),
                        feedback = q.getJSONArray("feedback").strings(), explanation = q.optString("explanation"),
                    )
                }
            }
            val videos = runCatching {
                val v = JSONObject(videosText!!)
                v.keys().asSequence().filter { !it.startsWith("_") }.associateWith { v.getString(it) }
            }.getOrDefault(emptyMap())
            return Course(modules, pages, explainers, quizzes, videos)
        }
    }
}

private fun JSONArray.objects(): List<JSONObject> = (0 until length()).map { getJSONObject(it) }
private fun JSONArray.strings(): List<String> = (0 until length()).map { getString(it) }
