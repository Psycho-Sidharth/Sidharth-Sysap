package org.counsellingcell.lms.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView

/** Plays a recorded video for a page (see assets/videos.json). Watching to the end marks the page complete. */
@Composable
fun VideoScreen(vm: AppViewModel, pageId: String, onBack: () -> Unit) {
    val course by vm.course.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val c = course
    Scaffold(topBar = { LmsTopBar("Video · ${c?.page(pageId)?.title.orEmpty()}", onBack) }) { pad ->
        if (c == null) return@Scaffold Box(Modifier.padding(pad)) { Loading() }
        val url = remember(pageId) { videoFor(context, c, pageId) }
        if (url == null) return@Scaffold Box(Modifier.padding(pad).padding(24.dp)) { Text("No video is set up for this page.") }
        val player = remember(url) {
            ExoPlayer.Builder(context).build().apply {
                setMediaItem(MediaItem.fromUri(url))
                prepare()
                playWhenReady = true
                addListener(object : Player.Listener {
                    override fun onPlaybackStateChanged(state: Int) {
                        if (state == Player.STATE_ENDED) vm.setComplete(pageId, true)
                    }
                })
            }
        }
        DisposableEffect(player) { onDispose { player.release() } }
        AndroidView(
            factory = { PlayerView(it).apply { this.player = player } },
            modifier = Modifier.padding(pad).fillMaxSize().background(Color.Black),
        )
    }
}
