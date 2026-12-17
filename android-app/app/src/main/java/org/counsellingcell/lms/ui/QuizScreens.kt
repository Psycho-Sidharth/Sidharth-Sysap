package org.counsellingcell.lms.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Timer
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.snapshots.SnapshotStateList
import androidx.compose.runtime.toMutableStateList
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.counsellingcell.lms.data.Question
import org.counsellingcell.lms.ui.theme.Coral
import org.counsellingcell.lms.ui.theme.Petrol
import org.counsellingcell.lms.ui.theme.Success
import kotlin.random.Random

/** A question with its options in a shuffled order; order[i] is the original index of displayed option i. */
data class Shuffled(val q: Question, val order: List<Int>) {
    val options get() = order.map { q.options[it] }
    val correct get() = order.indexOf(q.answer)
    fun feedbackFor(shown: Int) = q.feedback.getOrNull(order[shown]).orEmpty()
}

fun shuffle(qs: List<Question>, rnd: Random) = qs.map { Shuffled(it, it.options.indices.shuffled(rnd)) }

@Composable
private fun OptionRow(text: String, selected: Boolean, state: Boolean?, enabled: Boolean, onClick: () -> Unit) {
    // state: null = not yet marked, true = correct option, false = chosen wrong option
    val border = when (state) {
        true -> Success
        false -> MaterialTheme.colorScheme.error
        null -> if (selected) Petrol else MaterialTheme.colorScheme.outlineVariant
    }
    Card(
        Modifier.fillMaxWidth().clickable(enabled = enabled, onClick = onClick),
        border = BorderStroke(if (selected || state != null) 2.dp else 1.dp, border),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
    ) {
        Row(Modifier.padding(10.dp), verticalAlignment = Alignment.CenterVertically) {
            RadioButton(selected = selected, onClick = if (enabled) onClick else null)
            Text(text, style = MaterialTheme.typography.bodyLarge)
        }
    }
}

/** Module quiz: practice with feedback after every answer, then a score. Pass mark 70%. */
@Composable
fun QuizScreen(vm: AppViewModel, module: Int, onBack: () -> Unit) {
    val course by vm.course.collectAsStateWithLifecycle()
    val c = course
    var seed by rememberSaveable { mutableStateOf(Random.nextLong()) }
    val questions = remember(c, seed) { c?.quizzes?.get(module)?.let { shuffle(it, Random(seed)).shuffled(Random(seed + 1)) }.orEmpty() }
    var index by rememberSaveable(seed) { mutableIntStateOf(0) }
    var picked by rememberSaveable(seed, index) { mutableIntStateOf(-1) }
    var checked by rememberSaveable(seed, index) { mutableStateOf(false) }
    var score by rememberSaveable(seed) { mutableIntStateOf(0) }
    var finished by rememberSaveable(seed) { mutableStateOf(false) }

    Scaffold(topBar = { LmsTopBar("Module $module quiz", onBack) }) { pad ->
        if (c == null) return@Scaffold Box(Modifier.padding(pad)) { Loading() }
        if (questions.isEmpty()) return@Scaffold Box(Modifier.padding(pad).padding(24.dp)) { Text("No quiz for this module.") }
        Column(Modifier.padding(pad).fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
            if (finished) {
                val pct = score * 100 / questions.size
                val ok = AppViewModel.passed(score, questions.size)
                ResultCard(
                    title = if (ok) "Quiz passed" else "Not yet passed",
                    line = "You scored $score of ${questions.size} ($pct%). The pass mark is $PASS_PERCENT%.",
                    ok = ok,
                )
                Spacer(Modifier.height(12.dp))
                Text(
                    if (ok) "This module's quiz now counts towards unlocking the certification exam."
                    else "Review the module's lessons and handouts, then try again. Questions and options are reshuffled each time.",
                    style = MaterialTheme.typography.bodyMedium,
                )
                Spacer(Modifier.height(16.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = { seed = Random.nextLong() }) { Text("Try again") }
                    OutlinedButton(onClick = onBack) { Text("Back to module") }
                }
                return@Column
            }
            val q = questions[index]
            LinearProgressIndicator(progress = { (index + 1f) / questions.size }, modifier = Modifier.fillMaxWidth())
            Text("Question ${index + 1} of ${questions.size} · score $score", style = MaterialTheme.typography.labelMedium, modifier = Modifier.padding(vertical = 8.dp))
            Text(q.q.question, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.height(12.dp))
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                q.options.forEachIndexed { i, text ->
                    val state = when {
                        !checked -> null
                        i == q.correct -> true
                        i == picked -> false
                        else -> null
                    }
                    OptionRow(text, picked == i, state, enabled = !checked) { picked = i }
                }
            }
            if (checked) {
                val right = picked == q.correct
                Spacer(Modifier.height(12.dp))
                Card(colors = CardDefaults.cardColors(containerColor = if (right) Color(0xFFE3F3E9) else Color(0xFFFDE7E3))) {
                    Column(Modifier.padding(14.dp)) {
                        Text(if (right) "Correct" else "Not quite", fontWeight = FontWeight.Bold, color = if (right) Success else Coral)
                        val fb = q.feedbackFor(picked).removePrefix("Correct. ").removePrefix("Incorrect. ")
                        if (fb.isNotBlank()) Text(fb, style = MaterialTheme.typography.bodyMedium)
                        if (!right) {
                            Spacer(Modifier.height(6.dp))
                            Text("Best answer: ${q.options[q.correct]}", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
                            val why = q.feedbackFor(q.correct).removePrefix("Correct. ")
                            if (why.isNotBlank()) Text(why, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }
            Spacer(Modifier.height(16.dp))
            if (!checked) {
                Button(onClick = { checked = true; if (picked == q.correct) score++ }, enabled = picked >= 0, modifier = Modifier.fillMaxWidth()) { Text("Check answer") }
            } else {
                Button(
                    onClick = {
                        if (index < questions.lastIndex) index++ else {
                            finished = true
                            vm.recordQuiz(module, score, questions.size)
                        }
                    },
                    modifier = Modifier.fillMaxWidth(),
                ) { Text(if (index < questions.lastIndex) "Next question" else "See result") }
            }
        }
    }
}

@Composable
fun ResultCard(title: String, line: String, ok: Boolean) {
    Card(colors = CardDefaults.cardColors(containerColor = if (ok) Color(0xFFE3F3E9) else Color(0xFFFDE7E3)), modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(18.dp)) {
            Text(title, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = if (ok) Success else Coral)
            Text(line, style = MaterialTheme.typography.bodyLarge)
        }
    }
}

/**
 * Course certification exam: ten questions from each module's bank, options shuffled, a 90-minute limit,
 * no feedback until it is submitted. Passing (70%) issues a certificate.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ExamScreen(vm: AppViewModel, onBack: () -> Unit, onCertificate: () -> Unit) {
    val course by vm.course.collectAsStateWithLifecycle()
    val c = course
    val seed = rememberSaveable { Random.nextLong() }
    val questions = remember(c) {
        c?.let { cc ->
            val rnd = Random(seed)
            cc.modules.flatMap { m -> shuffle(cc.quizzes[m.n].orEmpty().shuffled(rnd).take(EXAM_PER_MODULE), rnd) }
        }.orEmpty()
    }
    val answers = rememberSaveable(saver = listSaver<SnapshotStateList<Int>, Int>(save = { it.toList() }, restore = { it.toMutableStateList() })) {
        mutableStateListOf()
    }
    if (answers.size != questions.size && questions.isNotEmpty()) { answers.clear(); repeat(questions.size) { answers.add(-1) } }
    var index by rememberSaveable { mutableIntStateOf(0) }
    var secondsLeft by rememberSaveable { mutableIntStateOf(EXAM_MINUTES * 60) }
    var submitted by rememberSaveable { mutableStateOf(false) }
    var confirm by rememberSaveable { mutableStateOf(false) }
    var leave by rememberSaveable { mutableStateOf(false) }
    var result by rememberSaveable { mutableStateOf<Pair<Int, String?>?>(null) }
    val scope = rememberCoroutineScope()

    fun submit() {
        if (submitted) return
        submitted = true
        val score = questions.indices.count { answers.getOrNull(it) == questions[it].correct }
        scope.launch { result = score to vm.recordExam(score, questions.size) }
    }

    LaunchedEffect(submitted, questions.size) {
        while (!submitted && questions.isNotEmpty() && secondsLeft > 0) {
            delay(1000); secondsLeft--
        }
        if (!submitted && questions.isNotEmpty() && secondsLeft <= 0) submit()
    }
    BackHandler(enabled = !submitted) { leave = true }

    Scaffold(topBar = {
        LmsTopBar("Certification exam", onBack = { if (submitted) onBack() else leave = true }, actions = {
            if (!submitted) Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(end = 12.dp)) {
                Icon(Icons.Filled.Timer, null)
                Text(" %d:%02d".format(secondsLeft / 60, secondsLeft % 60), color = if (secondsLeft < 300) Color(0xFFFFB3A1) else Color.White)
            }
        })
    }) { pad ->
        if (c == null || questions.isEmpty()) return@Scaffold Box(Modifier.padding(pad)) { Loading() }

        if (submitted) {
            Column(Modifier.padding(pad).fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
                val r = result
                if (r == null) { Loading(); return@Column }
                val (score, cert) = r
                val ok = cert != null
                ResultCard(
                    title = if (ok) "Congratulations — you passed" else "Not yet passed",
                    line = "You scored $score of ${questions.size} (${score * 100 / questions.size}%). The pass mark is $PASS_PERCENT%.",
                    ok = ok,
                )
                Spacer(Modifier.height(12.dp))
                Text("By module", style = MaterialTheme.typography.titleMedium)
                c.modules.forEach { m ->
                    val idx = questions.indices.filter { questions[it].q.module == m.n }
                    val right = idx.count { answers[it] == questions[it].correct }
                    Text("Module ${m.n} · ${m.title}: $right/${idx.size}", style = MaterialTheme.typography.bodyMedium)
                }
                Spacer(Modifier.height(16.dp))
                if (ok) Button(onClick = onCertificate, modifier = Modifier.fillMaxWidth()) { Text("View my certificate") }
                else Text("Revisit the modules where you scored lowest. You can retake the exam with a new set of questions.", style = MaterialTheme.typography.bodyMedium)
                Spacer(Modifier.height(8.dp))
                OutlinedButton(onClick = onBack, modifier = Modifier.fillMaxWidth()) { Text("Back to dashboard") }
                Spacer(Modifier.height(20.dp))
                Text("Review", style = MaterialTheme.typography.titleMedium)
                questions.forEachIndexed { i, q ->
                    val mine = answers[i]
                    val right = mine == q.correct
                    Column(Modifier.padding(vertical = 8.dp)) {
                        Text("${i + 1}. ${q.q.question}", fontWeight = FontWeight.Medium)
                        Text(
                            (if (right) "✓ " else "✗ ") + (if (mine >= 0) q.options[mine] else "No answer"),
                            color = if (right) Success else Coral, style = MaterialTheme.typography.bodyMedium,
                        )
                        if (!right) Text("Best answer: ${q.options[q.correct]}", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
            return@Scaffold
        }

        val q = questions[index]
        Column(Modifier.padding(pad).fillMaxSize()) {
            Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(16.dp)) {
                Text("Question ${index + 1} of ${questions.size} · Module ${q.q.module} · ${answers.count { it >= 0 }} answered",
                    style = MaterialTheme.typography.labelMedium)
                Spacer(Modifier.height(8.dp))
                Text(q.q.question, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(12.dp))
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    q.options.forEachIndexed { i, text -> OptionRow(text, answers[index] == i, null, true) { answers[index] = i } }
                }
                Spacer(Modifier.height(20.dp))
                Text("Jump to question", style = MaterialTheme.typography.labelMedium)
                Spacer(Modifier.height(6.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    questions.indices.forEach { i ->
                        val bg = when {
                            i == index -> Petrol
                            answers[i] >= 0 -> MaterialTheme.colorScheme.primaryContainer
                            else -> MaterialTheme.colorScheme.surfaceVariant
                        }
                        Box(
                            Modifier.size(34.dp).background(bg, RoundedCornerShape(6.dp)).clickable { index = i },
                            contentAlignment = Alignment.Center,
                        ) { Text("${i + 1}", color = if (i == index) Color.White else MaterialTheme.colorScheme.onSurface, style = MaterialTheme.typography.labelSmall) }
                    }
                }
            }
            Row(Modifier.navigationBarsPadding().padding(16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = { index-- }, enabled = index > 0) { Text("Previous") }
                Spacer(Modifier.width(4.dp))
                if (index < questions.lastIndex) Button(onClick = { index++ }, modifier = Modifier.weight(1f)) { Text("Next") }
                else Button(onClick = { confirm = true }, modifier = Modifier.weight(1f)) { Text("Submit exam") }
            }
        }

        if (confirm) AlertDialog(
            onDismissRequest = { confirm = false },
            title = { Text("Submit the exam?") },
            text = {
                val left = answers.count { it < 0 }
                Text(if (left > 0) "$left questions are unanswered and will be marked wrong." else "All questions are answered. You cannot change answers after submitting.")
            },
            confirmButton = { TextButton(onClick = { confirm = false; submit() }) { Text("Submit") } },
            dismissButton = { TextButton(onClick = { confirm = false }) { Text("Keep working") } },
        )
        if (leave) AlertDialog(
            onDismissRequest = { leave = false },
            title = { Text("Leave the exam?") },
            text = { Text("Your answers will be lost and nothing will be recorded. You can start a new exam later.") },
            confirmButton = { TextButton(onClick = { leave = false; onBack() }) { Text("Leave") } },
            dismissButton = { TextButton(onClick = { leave = false }) { Text("Stay") } },
        )
    }
}
