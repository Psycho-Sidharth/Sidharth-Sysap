package org.counsellingcell.lms

import org.counsellingcell.lms.data.Course
import org.counsellingcell.lms.data.Passwords
import org.counsellingcell.lms.data.Registration
import org.counsellingcell.lms.data.Validation
import org.counsellingcell.lms.ui.AppViewModel
import org.counsellingcell.lms.ui.EXAM_PER_MODULE
import org.counsellingcell.lms.ui.narration
import org.counsellingcell.lms.ui.shuffle
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import kotlin.random.Random

class CoreLogicTest {
    private val course: Course by lazy {
        Course.parse(File("src/main/assets/course.json").readText(), File("src/main/assets/videos.json").readText())
    }

    // ---- accounts ----

    private val good = Registration("Asha Rao", "asha@uni.edu", "Counsellor", "City University", "secret123", "secret123", true)

    @Test fun validRegistrationPasses() = assertNull(Validation.registration(good))

    @Test fun registrationRejectsBadInput() {
        assertNotNull(Validation.registration(good.copy(fullName = "A")))
        assertNotNull(Validation.registration(good.copy(email = "not-an-email")))
        assertNotNull(Validation.registration(good.copy(profession = "")))
        assertNotNull(Validation.registration(good.copy(password = "short1", confirm = "short1")))
        assertNotNull(Validation.registration(good.copy(password = "lettersonly", confirm = "lettersonly")))
        assertNotNull(Validation.registration(good.copy(confirm = "different1")))
        assertNotNull(Validation.registration(good.copy(accepted = false)))
    }

    @Test fun passwordHashing() {
        val salt = Passwords.newSalt()
        val hash = Passwords.hash("secret123", salt)
        assertNotEquals("secret123", hash)
        assertTrue(Passwords.matches("secret123", salt, hash))
        assertFalse(Passwords.matches("secret124", salt, hash))
        assertNotEquals(hash, Passwords.hash("secret123", Passwords.newSalt()))
    }

    // ---- content ----

    @Test fun courseLoads() {
        assertEquals(6, course.modules.size)
        assertEquals(120, course.modules.sumOf { it.hours })
        assertEquals(56, course.allLessons.size)
        assertTrue(course.pages.size > 150)
        course.modules.forEach { m ->
            assertTrue("module ${m.n} has lessons", course.lessonsOf(m.n).isNotEmpty())
            assertNotNull("module ${m.n} has a syllabus page", course.page("m${m.n}"))
        }
    }

    @Test fun everyLessonHasAnExplainer() {
        course.allLessons.forEach { l ->
            val slides = course.explainers[l.id]
            assertNotNull("explainer for ${l.id}", slides)
            assertTrue(slides!!.size >= 5)
            slides.forEach { assertTrue("slide title in ${l.id}", it.title.isNotBlank()) }
            assertTrue(narration(slides[0], 0, slides.size, l.title).startsWith(l.title))
        }
    }

    @Test fun quizBanksAreValid() {
        course.modules.forEach { m ->
            val qs = course.quizzes[m.n].orEmpty()
            assertEquals("module ${m.n} quiz size", 20, qs.size)
            assertTrue("enough questions for the exam", qs.size >= EXAM_PER_MODULE)
            qs.forEach { q ->
                assertTrue(q.question.isNotBlank() && !q.question.startsWith("::"))
                assertTrue(q.options.size >= 2)
                assertTrue(q.answer in q.options.indices)
            }
        }
    }

    @Test fun internalLinksResolve() {
        var checked = 0
        val link = Regex("""\]\(([^)\s]+\.md(?:#[^)\s]*)?)\)""")
        course.pages.forEach { p ->
            link.findAll(p.markdown).forEach { m ->
                val href = m.groupValues[1]
                if (!href.startsWith("http")) {
                    checked++
                    assertNotNull("link $href in ${p.path}", course.resolveLink(p, href))
                }
            }
        }
        assertTrue(checked > 0)
    }

    @Test fun searchFindsTopics() {
        assertTrue(course.search("safety plan").isNotEmpty())
        assertTrue(course.search("de-escalation").isNotEmpty())
    }

    // ---- scoring ----

    @Test fun passMarkIsSeventyPercent() {
        assertTrue(AppViewModel.passed(42, 60))
        assertFalse(AppViewModel.passed(41, 60))
        assertTrue(AppViewModel.passed(14, 20))
        assertFalse(AppViewModel.passed(13, 20))
        assertFalse(AppViewModel.passed(0, 0))
    }

    @Test fun shuffledOptionsKeepTheRightAnswer() {
        val qs = shuffle(course.quizzes.getValue(1), Random(7))
        qs.forEach { s ->
            assertEquals(s.q.options[s.q.answer], s.options[s.correct])
            assertEquals(s.q.options.toSet(), s.options.toSet())
        }
    }
}
