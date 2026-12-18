package org.counsellingcell.lms.ui

import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.SkipNext
import androidx.compose.material.icons.filled.SkipPrevious
import androidx.compose.material.icons.automirrored.filled.VolumeOff
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.delay
import org.counsellingcell.lms.data.Slide
import org.counsellingcell.lms.ui.theme.Coral
import org.counsellingcell.lms.ui.theme.Peach
import org.counsellingcell.lms.ui.theme.Petrol
import org.counsellingcell.lms.ui.theme.PetrolDark
import org.counsellingcell.lms.ui.theme.Sky
import java.util.Locale

/** What the narrator says for one slide: the title, then each point. Facilitator notes are not read. */
fun narration(slide: Slide, index: Int, count: Int, lessonTitle: String): String = buildString {
    if (index == 0) append("$lessonTitle. ")
    append(slide.title.trimEnd('.')).append(". ")
    slide.bullets.forEach { append(it.trimEnd('.', ';')).append(". ") }
    if (index == count - 1) append("That is the end of this explainer.")
}

/**
 * Narrated explainer video for a lesson. Slides come from the lesson's slide outline and key takeaways;
 * the device's text-to-speech voice reads each slide and the player advances when it finishes.
 * Without a voice it advances on a timer, so it still plays silently with captions.
 */
@Composable
fun ExplainerScreen(vm: AppViewModel, pageId: String, onBack: () -> Unit) {
    val course by vm.course.collectAsStateWithLifecycle()
    val c = course
    val page = c?.page(pageId)
    val slides = c?.explainers?.get(pageId).orEmpty()
    val context = LocalContext.current

    var index by rememberSaveable { mutableIntStateOf(0) }
    var playing by rememberSaveable { mutableStateOf(true) }
    var muted by rememberSaveable { mutableStateOf(false) }
    var speed by rememberSaveable { mutableFloatStateOf(1f) }
    var ttsReady by remember { mutableStateOf<Boolean?>(null) }   // null = still starting
    var finishedSlide by remember { mutableIntStateOf(-1) }        // set by the voice when a slide ends
    var elapsed by remember { mutableFloatStateOf(0f) }            // 0..1 progress within the slide

    var initStatus by remember { mutableStateOf<Int?>(null) }
    val tts = remember {
        val engine = TextToSpeech(context) { status -> initStatus = status }
        engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) {}
            override fun onDone(utteranceId: String?) { utteranceId?.toIntOrNull()?.let { finishedSlide = it } }
            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String?) { utteranceId?.toIntOrNull()?.let { finishedSlide = it } }
        })
        engine
    }
    DisposableEffect(Unit) { onDispose { tts.stop(); tts.shutdown() } }
    LaunchedEffect(initStatus) {
        val status = initStatus ?: return@LaunchedEffect
        fun usable(r: Int) = r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED
        ttsReady = status == TextToSpeech.SUCCESS &&
            (usable(tts.setLanguage(Locale.getDefault())) || usable(tts.setLanguage(Locale.US)))
    }

    // Speak (or time) the current slide whenever it, play state, voice or speed changes.
    LaunchedEffect(index, playing, muted, speed, ttsReady, slides.size) {
        tts.stop()
        elapsed = 0f
        if (!playing || slides.isEmpty() || ttsReady == null) return@LaunchedEffect
        val text = narration(slides[index], index, slides.size, page?.title.orEmpty())
        val estimateMs = ((1800 + text.split(' ').size * 380) / speed).toLong()
        if (ttsReady == true && !muted) {
            tts.setSpeechRate(speed)
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, Bundle(), index.toString())
            // Show approximate progress while the voice speaks; the voice's onDone moves us on.
            val start = System.currentTimeMillis()
            while (true) {
                delay(200)
                elapsed = ((System.currentTimeMillis() - start).toFloat() / estimateMs).coerceAtMost(0.98f)
            }
        } else {
            val start = System.currentTimeMillis()
            while (elapsed < 1f) {
                delay(100)
                elapsed = (System.currentTimeMillis() - start).toFloat() / estimateMs
            }
            finishedSlide = index
        }
    }
    LaunchedEffect(finishedSlide) {
        if (finishedSlide < 0 || finishedSlide != index || !playing) return@LaunchedEffect
        delay(500)
        if (index < slides.lastIndex) index++ else {
            playing = false
            vm.setComplete(pageId, true)
        }
        finishedSlide = -1
    }

    Scaffold(topBar = { LmsTopBar("Explainer · ${page?.title.orEmpty()}", onBack) }) { pad ->
        if (c == null || page == null) return@Scaffold Box(Modifier.padding(pad)) { Loading() }
        if (slides.isEmpty()) return@Scaffold Box(Modifier.padding(pad).padding(24.dp)) { Text("This page has no explainer.") }
        val slide = slides[index]
        Column(Modifier.padding(pad).fillMaxSize()) {
            // The "screen" of the video.
            Box(
                Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .background(Brush.linearGradient(listOf(Petrol, PetrolDark)))
                    .padding(22.dp),
            ) {
                AnimatedContent(
                    targetState = index,
                    transitionSpec = { (slideInHorizontally { it / 3 } + fadeIn()) togetherWith (slideOutHorizontally { -it / 3 } + fadeOut()) },
                    label = "slide",
                ) { i ->
                    val s = slides[i]
                    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
                        Text("SLIDE ${i + 1} OF ${slides.size}", color = Sky, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                        Spacer(Modifier.height(10.dp))
                        Text(s.title, color = Color.White, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                        Spacer(Modifier.height(18.dp))
                        s.bullets.forEachIndexed { b, text ->
                            Row(Modifier.padding(bottom = 12.dp)) {
                                Box(Modifier.padding(top = 7.dp).size(10.dp).background(if (b % 2 == 0) Coral else Peach, CircleShape))
                                Spacer(Modifier.width(12.dp))
                                Text(text, color = Color.White, style = MaterialTheme.typography.titleMedium)
                            }
                        }
                    }
                }
            }
            LinearProgressIndicator(
                progress = { (index + elapsed.coerceIn(0f, 1f)) / slides.size },
                modifier = Modifier.fillMaxWidth().height(5.dp), color = Coral,
            )
            Column(Modifier.navigationBarsPadding().padding(16.dp)) {
                Text(
                    when (ttsReady) {
                        null -> "Starting narrator…"
                        false -> "No text-to-speech voice on this device: slides advance on a timer. Install a voice under Settings › Accessibility › Text-to-speech."
                        true -> if (muted) "Narration muted: slides advance on a timer." else "Narrated by your device's voice."
                    },
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(Modifier.height(10.dp))
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                    IconButton(onClick = { muted = !muted }) { Icon(if (muted) Icons.AutoMirrored.Filled.VolumeOff else Icons.AutoMirrored.Filled.VolumeUp, if (muted) "Unmute" else "Mute") }
                    IconButton(onClick = { if (index > 0) index-- }, enabled = index > 0) { Icon(Icons.Filled.SkipPrevious, "Previous slide") }
                    FilledIconButton(
                        onClick = {
                            if (!playing && index == slides.lastIndex) index = 0
                            playing = !playing
                        },
                        modifier = Modifier.size(56.dp),
                        colors = IconButtonDefaults.filledIconButtonColors(containerColor = Coral),
                        shape = RoundedCornerShape(28.dp),
                    ) { Icon(if (playing) Icons.Filled.Pause else Icons.Filled.PlayArrow, if (playing) "Pause" else "Play") }
                    IconButton(onClick = { if (index < slides.lastIndex) index++ }, enabled = index < slides.lastIndex) { Icon(Icons.Filled.SkipNext, "Next slide") }
                    Text("${index + 1}/${slides.size}", style = MaterialTheme.typography.labelLarge)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(0.8f, 1f, 1.25f, 1.5f).forEach { s ->
                        FilterChip(selected = speed == s, onClick = { speed = s }, label = { Text("${s}×") })
                    }
                }
                if (!playing && index == slides.lastIndex) {
                    Text("Explainer finished: lesson marked complete.", color = MaterialTheme.colorScheme.tertiary, style = MaterialTheme.typography.bodyMedium)
                }
            }
        }
    }
}
