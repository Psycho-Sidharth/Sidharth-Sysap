package org.counsellingcell.lms.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.counsellingcell.lms.ui.theme.Coral
import org.counsellingcell.lms.ui.theme.Success

@Composable
fun ProfileScreen(vm: AppViewModel, onBack: () -> Unit, onCertificate: () -> Unit, onLoggedOut: () -> Unit) {
    val user by vm.user.collectAsStateWithLifecycle()
    val quizzes by vm.quizAttempts.collectAsStateWithLifecycle()
    val exams by vm.examAttempts.collectAsStateWithLifecycle()
    val done by vm.completed.collectAsStateWithLifecycle()
    Scaffold(topBar = { LmsTopBar("My profile", onBack) }) { pad ->
        val u = user ?: return@Scaffold Box(Modifier.padding(pad)) { Loading() }
        LazyColumn(Modifier.padding(pad), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp)) {
                        Text(u.fullName, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                        Text(u.email)
                        Text("${u.profession} · ${u.institution}", style = MaterialTheme.typography.bodyMedium)
                        Text("Member since ${certDate(u.createdAt)} · ${done.size} pages completed", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
            if (exams.any { it.passed }) item { OutlinedButton(onClick = onCertificate, modifier = Modifier.fillMaxWidth()) { Text("View certificate") } }
            item { Text("Certification exam attempts", style = MaterialTheme.typography.titleMedium) }
            if (exams.isEmpty()) item { Text("None yet.", style = MaterialTheme.typography.bodyMedium) }
            items(exams, key = { "e${it.id}" }) { e ->
                Text("${certDate(e.takenAt)} · ${e.score}/${e.total} · ${if (e.passed) "passed" else "not passed"}",
                    color = if (e.passed) Success else Coral)
            }
            item { Text("Module quiz attempts", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 8.dp)) }
            if (quizzes.isEmpty()) item { Text("None yet.", style = MaterialTheme.typography.bodyMedium) }
            items(quizzes, key = { "q${it.id}" }) { q ->
                Text("Module ${q.module} · ${certDate(q.takenAt)} · ${q.score}/${q.total} · ${if (q.passed) "passed" else "not passed"}",
                    color = if (q.passed) Success else Coral)
            }
            item {
                OutlinedButton(onClick = { vm.logout(); onLoggedOut() }, modifier = Modifier.fillMaxWidth().padding(top = 16.dp)) { Text("Sign out") }
            }
        }
    }
}
