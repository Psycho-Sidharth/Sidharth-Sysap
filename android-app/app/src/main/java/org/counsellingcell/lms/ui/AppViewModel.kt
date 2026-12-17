package org.counsellingcell.lms.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.counsellingcell.lms.LmsApplication
import org.counsellingcell.lms.data.AuthResult
import org.counsellingcell.lms.data.Course
import org.counsellingcell.lms.data.ExamAttempt
import org.counsellingcell.lms.data.Progress
import org.counsellingcell.lms.data.QuizAttempt
import org.counsellingcell.lms.data.Registration
import org.counsellingcell.lms.data.User
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID

const val PASS_PERCENT = 70
const val EXAM_PER_MODULE = 10
const val EXAM_MINUTES = 90

/** Where a learner stands in one module. */
data class ModuleStatus(val lessonsDone: Int, val lessonsTotal: Int, val quizPassed: Boolean, val bestQuiz: Int?) {
    val complete get() = lessonsDone >= lessonsTotal && quizPassed
    val fraction get() = if (lessonsTotal == 0) 0f else lessonsDone.toFloat() / lessonsTotal
}

@OptIn(ExperimentalCoroutinesApi::class)
class AppViewModel(app: Application) : AndroidViewModel(app) {
    private val lms = app as LmsApplication
    private val db = lms.database

    private val _course = MutableStateFlow<Course?>(null)
    val course: StateFlow<Course?> = _course.asStateFlow()

    private val _userId = MutableStateFlow(lms.session.userId)
    val userId: StateFlow<Long> = _userId.asStateFlow()

    val user: StateFlow<User?> = _userId.flatMapLatest { id ->
        if (id < 0) flowOf(null) else db.users().observe(id)
    }.stateIn(viewModelScope, SharingStarted.Eagerly, null)

    val completed: StateFlow<Set<String>> = _userId.flatMapLatest { id ->
        if (id < 0) flowOf(emptyList()) else db.progress().completed(id)
    }.map { it.toSet() }.stateIn(viewModelScope, SharingStarted.Eagerly, emptySet())

    val quizAttempts: StateFlow<List<QuizAttempt>> = _userId.flatMapLatest { id ->
        if (id < 0) flowOf(emptyList()) else db.attempts().quizzes(id)
    }.stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

    val examAttempts: StateFlow<List<ExamAttempt>> = _userId.flatMapLatest { id ->
        if (id < 0) flowOf(emptyList()) else db.attempts().exams(id)
    }.stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

    init {
        viewModelScope.launch {
            _course.value = withContext(Dispatchers.IO) { Course.load(getApplication()) }
        }
    }

    // ---- accounts -------------------------------------------------------

    suspend fun register(r: Registration): String? = withContext(Dispatchers.Default) {
        when (val res = lms.auth.register(r)) {
            is AuthResult.Ok -> { _userId.value = res.user.id; null }
            is AuthResult.Error -> res.message
        }
    }

    suspend fun login(email: String, password: String): String? = withContext(Dispatchers.Default) {
        when (val res = lms.auth.login(email, password)) {
            is AuthResult.Ok -> { _userId.value = res.user.id; null }
            is AuthResult.Error -> res.message
        }
    }

    fun logout() {
        lms.auth.logout()
        _userId.value = -1
    }

    // ---- progress -------------------------------------------------------

    fun setComplete(pageId: String, done: Boolean) {
        val id = _userId.value
        if (id < 0) return
        viewModelScope.launch(Dispatchers.IO) {
            if (done) db.progress().mark(Progress(id, pageId)) else db.progress().unmark(id, pageId)
        }
    }

    fun recordQuiz(module: Int, score: Int, total: Int) {
        val id = _userId.value
        if (id < 0) return
        viewModelScope.launch(Dispatchers.IO) {
            db.attempts().addQuiz(QuizAttempt(userId = id, module = module, score = score, total = total, passed = passed(score, total)))
        }
    }

    /** Saves an exam attempt; returns the certificate id when the learner passed. */
    suspend fun recordExam(score: Int, total: Int): String? {
        val id = _userId.value
        if (id < 0) return null
        val ok = passed(score, total)
        val cert = if (ok) newCertificateId() else null
        withContext(Dispatchers.IO) {
            db.attempts().addExam(ExamAttempt(userId = id, score = score, total = total, passed = ok, certificateId = cert))
        }
        return cert
    }

    fun moduleStatus(course: Course, module: Int, done: Set<String>, quizzes: List<QuizAttempt>): ModuleStatus {
        val lessons = course.lessonsOf(module)
        val mine = quizzes.filter { it.module == module }
        val best = mine.maxOfOrNull { it.score * 100 / it.total.coerceAtLeast(1) }
        return ModuleStatus(lessons.count { it.id in done }, lessons.size, mine.any { it.passed }, best)
    }

    companion object {
        fun passed(score: Int, total: Int) = total > 0 && score * 100 >= PASS_PERCENT * total

        private fun newCertificateId(): String {
            val day = SimpleDateFormat("yyyyMMdd", Locale.US).format(Date())
            val tail = UUID.randomUUID().toString().replace("-", "").take(6).uppercase()
            return "CPL-$day-$tail"
        }
    }
}
