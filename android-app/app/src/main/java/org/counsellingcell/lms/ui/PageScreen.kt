package org.counsellingcell.lms.ui

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.text.method.LinkMovementMethod
import android.util.TypedValue
import android.widget.TextView
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.OndemandVideo
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import io.noties.markwon.AbstractMarkwonPlugin
import io.noties.markwon.Markwon
import io.noties.markwon.MarkwonConfiguration
import io.noties.markwon.ext.strikethrough.StrikethroughPlugin
import io.noties.markwon.ext.tables.TablePlugin
import org.counsellingcell.lms.data.Course
import org.counsellingcell.lms.ui.theme.Ink
import org.counsellingcell.lms.ui.theme.Petrol
import org.counsellingcell.lms.ui.theme.Success

/** A video for a page: an https URL or asset:///videos/<file>.mp4 from videos.json, or assets/videos/<page id>.mp4. */
fun videoFor(context: Context, course: Course, pageId: String): String? {
    course.videos[pageId]?.let { return it }
    val files = runCatching { context.assets.list("videos")?.toList() }.getOrNull().orEmpty()
    return if ("$pageId.mp4" in files) "asset:///videos/$pageId.mp4" else null
}

@Composable
fun PageScreen(
    vm: AppViewModel,
    pageId: String,
    onBack: () -> Unit,
    onPage: (String) -> Unit,
    onExplainer: (String) -> Unit,
    onVideo: (String) -> Unit,
) {
    val course by vm.course.collectAsStateWithLifecycle()
    val done by vm.completed.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val c = course
    val page = c?.page(pageId)

    Scaffold(
        topBar = { LmsTopBar(page?.title ?: "", onBack) },
        bottomBar = {
            if (page != null) Surface(tonalElevation = 3.dp) {
                Row(
                    Modifier.fillMaxWidth().navigationBarsPadding().padding(horizontal = 16.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically,
                ) {
                    val isDone = page.id in done
                    if (isDone) {
                        OutlinedButton(onClick = { vm.setComplete(page.id, false) }) {
                            Icon(Icons.Filled.CheckCircle, null, tint = Success); Text("  Completed")
                        }
                    } else {
                        Button(onClick = { vm.setComplete(page.id, true) }) { Text("Mark complete") }
                    }
                    val next = c.pagesOf(page.module).let { list -> list.getOrNull(list.indexOf(page) + 1) }
                    if (next != null) FilledTonalButton(onClick = { onPage(next.id) }) { Text("Next", maxLines = 1) }
                }
            }
        },
    ) { pad ->
        if (c == null || page == null) return@Scaffold Box(Modifier.padding(pad)) { Loading() }
        val video = remember(page.id) { videoFor(context, c, page.id) }
        Column(Modifier.padding(pad).fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
            if (c.explainers.containsKey(page.id) || video != null) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 12.dp)) {
                    if (c.explainers.containsKey(page.id)) Button(
                        onClick = { onExplainer(page.id) },
                        colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.secondary),
                    ) { Icon(Icons.Filled.PlayArrow, null); Text(" Play explainer") }
                    if (video != null) FilledTonalButton(onClick = { onVideo(page.id) }) {
                        Icon(Icons.Filled.OndemandVideo, null); Text(" Watch video")
                    }
                }
            }
            Markdown(page.markdown) { href ->
                val target = c.resolveLink(page, href)
                when {
                    target != null -> onPage(target.first.id)
                    href.startsWith("http") || href.startsWith("mailto:") ->
                        runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(href))) }
                }
            }
        }
    }
}

@Composable
fun Markdown(markdown: String, onLink: (String) -> Unit) {
    val context = LocalContext.current
    val linkHandler by rememberUpdatedState(onLink)
    val markwon = remember {
        Markwon.builder(context)
            .usePlugin(TablePlugin.create(context))
            .usePlugin(StrikethroughPlugin.create())
            .usePlugin(object : AbstractMarkwonPlugin() {
                override fun configureConfiguration(builder: MarkwonConfiguration.Builder) {
                    builder.linkResolver { _, link -> linkHandler(link) }
                }
            })
            .build()
    }
    AndroidView(
        modifier = Modifier.fillMaxWidth(),
        factory = { ctx ->
            TextView(ctx).apply {
                setTextColor(Ink.toArgb())
                setLinkTextColor(Petrol.toArgb())
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
                setLineSpacing(0f, 1.25f)
                movementMethod = LinkMovementMethod.getInstance()
                setTextIsSelectable(false)
            }
        },
        update = { tv -> markwon.setMarkdown(tv, markdown) },
    )
}
