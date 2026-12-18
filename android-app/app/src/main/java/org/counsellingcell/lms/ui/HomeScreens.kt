package org.counsellingcell.lms.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.PlayCircle
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.WorkspacePremium
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.automirrored.outlined.MenuBook
import androidx.compose.material.icons.outlined.Quiz
import androidx.compose.material.icons.outlined.RadioButtonUnchecked
import androidx.compose.material.icons.outlined.TheaterComedy
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.counsellingcell.lms.data.Course
import org.counsellingcell.lms.data.Page
import org.counsellingcell.lms.ui.theme.Coral
import org.counsellingcell.lms.ui.theme.Petrol
import org.counsellingcell.lms.ui.theme.Sky
import org.counsellingcell.lms.ui.theme.Success

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LmsTopBar(title: String, onBack: (() -> Unit)? = null, actions: @Composable () -> Unit = {}) {
    TopAppBar(
        title = { Text(title, maxLines = 1, overflow = TextOverflow.Ellipsis) },
        navigationIcon = {
            if (onBack != null) IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back") }
        },
        actions = { actions() },
        colors = TopAppBarDefaults.topAppBarColors(
            containerColor = Petrol, titleContentColor = Color.White,
            navigationIconContentColor = Color.White, actionIconContentColor = Color.White,
        ),
    )
}

@Composable
fun Loading() = Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CircularProgressIndicator() }

fun groupIcon(group: String): ImageVector = when (group) {
    "Lessons" -> Icons.AutoMirrored.Outlined.MenuBook
    "Practice" -> Icons.Outlined.TheaterComedy
    "Assessment" -> Icons.AutoMirrored.Outlined.Assignment
    "Mentorship" -> Icons.Outlined.Groups
    else -> Icons.Outlined.Description
}

@Composable
fun HomeScreen(
    vm: AppViewModel,
    onModule: (Int) -> Unit,
    onPage: (String) -> Unit,
    onExam: () -> Unit,
    onCertificate: () -> Unit,
    onProfile: () -> Unit,
    onSearch: () -> Unit,
) {
    val course by vm.course.collectAsStateWithLifecycle()
    val user by vm.user.collectAsStateWithLifecycle()
    val done by vm.completed.collectAsStateWithLifecycle()
    val quizzes by vm.quizAttempts.collectAsStateWithLifecycle()
    val exams by vm.examAttempts.collectAsStateWithLifecycle()

    Scaffold(topBar = {
        LmsTopBar("Counselling Practice LMS", actions = {
            IconButton(onClick = onSearch) { Icon(Icons.Filled.Search, "Search") }
            IconButton(onClick = onProfile) { Icon(Icons.Filled.Person, "Profile") }
        })
    }) { pad ->
        val c = course ?: return@Scaffold Box(Modifier.padding(pad)) { Loading() }
        val statuses = c.modules.map { vm.moduleStatus(c, it.n, done, quizzes) }
        val lessonsDone = statuses.sumOf { it.lessonsDone }
        val lessonsTotal = statuses.sumOf { it.lessonsTotal }
        val unlocked = statuses.all { it.complete }
        val certified = exams.any { it.passed }

        LazyColumn(Modifier.padding(pad), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item {
                Card(colors = CardDefaults.cardColors(containerColor = Petrol)) {
                    Column(Modifier.padding(18.dp)) {
                        Text("Welcome, ${user?.fullName?.substringBefore(' ') ?: "learner"}", color = Color.White,
                            style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                        Text("120 h of training and 30 h of mentorship across 6 modules", color = Sky, style = MaterialTheme.typography.bodyMedium)
                        Spacer(Modifier.height(14.dp))
                        LinearProgressIndicator(
                            progress = { if (lessonsTotal == 0) 0f else lessonsDone.toFloat() / lessonsTotal },
                            modifier = Modifier.fillMaxWidth().height(8.dp),
                            color = Coral, trackColor = Color.White.copy(alpha = 0.25f),
                        )
                        Spacer(Modifier.height(6.dp))
                        Text("$lessonsDone of $lessonsTotal lessons · ${statuses.count { it.quizPassed }} of 6 quizzes passed",
                            color = Color.White, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
            items(c.modules, key = { it.n }) { m ->
                val s = statuses[m.n - 1]
                Card(Modifier.fillMaxWidth().clickable { onModule(m.n) }) {
                    Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            Modifier.size(44.dp).background(if (s.complete) Success else Petrol, CircleShape),
                            contentAlignment = Alignment.Center,
                        ) {
                            if (s.complete) Icon(Icons.Filled.CheckCircle, null, tint = Color.White)
                            else Text("${m.n}", color = Color.White, fontWeight = FontWeight.Bold)
                        }
                        Spacer(Modifier.width(14.dp))
                        Column(Modifier.weight(1f)) {
                            Text(m.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                            Text("${m.hours} h · ${s.lessonsTotal} lessons · quiz ${if (s.quizPassed) "passed" else "to do"}",
                                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.height(6.dp))
                            LinearProgressIndicator(progress = { s.fraction }, modifier = Modifier.fillMaxWidth())
                        }
                        Icon(Icons.AutoMirrored.Filled.ArrowForward, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
            item {
                Card(
                    Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = if (unlocked) MaterialTheme.colorScheme.secondaryContainer else MaterialTheme.colorScheme.surfaceVariant),
                ) {
                    Column(Modifier.padding(18.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(if (unlocked) Icons.Filled.WorkspacePremium else Icons.Filled.Lock, null, tint = if (unlocked) Coral else MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.width(8.dp))
                            Text("Course certification exam", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                        }
                        Spacer(Modifier.height(6.dp))
                        Text(
                            if (unlocked) "${EXAM_PER_MODULE * 6} questions drawn from all six modules · $EXAM_MINUTES minutes · pass mark $PASS_PERCENT%."
                            else "Unlocks when every lesson is marked complete and all six module quizzes are passed (${statuses.count { it.complete }} of 6 modules done).",
                            style = MaterialTheme.typography.bodyMedium,
                        )
                        Spacer(Modifier.height(10.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            FilledTonalButton(onClick = onExam, enabled = unlocked) { Text(if (exams.isEmpty()) "Start exam" else "Retake exam") }
                            if (certified) FilledTonalButton(onClick = onCertificate) { Text("My certificate") }
                        }
                    }
                }
            }
            item { Text("Course documents", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 8.dp)) }
            items(c.pagesOf(0), key = { it.id }) { p -> PageRow(p, p.id in done) { onPage(p.id) } }
        }
    }
}

@Composable
fun PageRow(p: Page, done: Boolean, hasExplainer: Boolean = false, onClick: () -> Unit) {
    Card(
        Modifier.fillMaxWidth().clickable(onClick = onClick),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = RoundedCornerShape(10.dp),
    ) {
        Row(Modifier.padding(horizontal = 14.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(groupIcon(p.group), null, tint = Petrol)
            Spacer(Modifier.width(12.dp))
            Text(p.title, Modifier.weight(1f), style = MaterialTheme.typography.bodyLarge)
            if (hasExplainer) Icon(Icons.Filled.PlayCircle, "Has explainer", tint = Coral, modifier = Modifier.padding(end = 6.dp))
            if (done) Icon(Icons.Filled.CheckCircle, "Complete", tint = Success)
            else if (p.group == "Lessons") Icon(Icons.Outlined.RadioButtonUnchecked, "Not complete", tint = MaterialTheme.colorScheme.outline)
        }
    }
}

@Composable
fun ModuleScreen(vm: AppViewModel, n: Int, onBack: () -> Unit, onPage: (String) -> Unit, onQuiz: () -> Unit) {
    val course by vm.course.collectAsStateWithLifecycle()
    val done by vm.completed.collectAsStateWithLifecycle()
    val quizzes by vm.quizAttempts.collectAsStateWithLifecycle()
    val c = course
    val m = c?.modules?.firstOrNull { it.n == n }
    Scaffold(topBar = { LmsTopBar(if (m != null) "Module $n" else "Module", onBack) }) { pad ->
        if (c == null || m == null) return@Scaffold Box(Modifier.padding(pad)) { Loading() }
        val s = vm.moduleStatus(c, n, done, quizzes)
        val pages = c.pagesOf(n)
        val groups = listOf("Overview", "Lessons", "Practice", "Assessment", "Mentorship", "Handouts", "References")
        LazyColumn(Modifier.padding(pad), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            item {
                Column {
                    Text(m.title, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = Petrol)
                    Text("${m.hours} h instruction + 5 h mentorship", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (m.overview.isNotBlank()) {
                        Spacer(Modifier.height(8.dp))
                        Text(m.overview, style = MaterialTheme.typography.bodyMedium)
                    }
                    Spacer(Modifier.height(10.dp))
                    LinearProgressIndicator(progress = { s.fraction }, modifier = Modifier.fillMaxWidth())
                    Text("${s.lessonsDone}/${s.lessonsTotal} lessons complete", style = MaterialTheme.typography.bodySmall)
                }
            }
            item {
                Card(
                    Modifier.fillMaxWidth().clickable(onClick = onQuiz),
                    colors = CardDefaults.cardColors(containerColor = if (s.quizPassed) Color(0xFFE3F3E9) else MaterialTheme.colorScheme.secondaryContainer),
                ) {
                    Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Outlined.Quiz, null, tint = if (s.quizPassed) Success else Coral)
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text("Module quiz", fontWeight = FontWeight.SemiBold)
                            Text(
                                when {
                                    s.quizPassed -> "Passed · best score ${s.bestQuiz}%"
                                    s.bestQuiz != null -> "Best score ${s.bestQuiz}% · pass mark $PASS_PERCENT%"
                                    else -> "${c.quizzes[n]?.size ?: 0} questions · pass mark $PASS_PERCENT%"
                                },
                                style = MaterialTheme.typography.bodySmall,
                            )
                        }
                        Icon(Icons.AutoMirrored.Filled.ArrowForward, null)
                    }
                }
            }
            groups.forEach { g ->
                val inGroup = pages.filter { it.group == g }
                if (inGroup.isNotEmpty()) {
                    item(key = "h-$g") {
                        Text(if (g == "Overview") "Syllabus" else g, style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 10.dp))
                    }
                    items(inGroup, key = { it.id }) { p ->
                        PageRow(p, p.id in done, hasExplainer = c.explainers.containsKey(p.id)) { onPage(p.id) }
                    }
                }
            }
        }
    }
}

@Composable
fun SearchScreen(vm: AppViewModel, onBack: () -> Unit, onPage: (String) -> Unit) {
    val course by vm.course.collectAsStateWithLifecycle()
    var q by rememberSaveable { mutableStateOf("") }
    Scaffold(topBar = { LmsTopBar("Search the course", onBack) }) { pad ->
        val c: Course = course ?: return@Scaffold Box(Modifier.padding(pad)) { Loading() }
        val results = c.search(q)
        LazyColumn(Modifier.padding(pad), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            item {
                OutlinedTextField(q, { q = it }, label = { Text("e.g. safety plan, de-escalation, POSH") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                if (q.length >= 2) Text("${results.size} results", style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 6.dp))
            }
            items(results.take(100), key = { it.id }) { p ->
                Column {
                    Text(if (p.module == 0) "Course" else "Module ${p.module} · ${p.group}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    PageRow(p, false) { onPage(p.id) }
                }
            }
        }
    }
}
