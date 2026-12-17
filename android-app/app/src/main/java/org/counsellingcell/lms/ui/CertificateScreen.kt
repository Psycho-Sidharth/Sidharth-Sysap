package org.counsellingcell.lms.ui

import android.content.Context
import android.content.Intent
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.WorkspacePremium
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import org.counsellingcell.lms.data.ExamAttempt
import org.counsellingcell.lms.data.User
import org.counsellingcell.lms.ui.theme.Coral
import org.counsellingcell.lms.ui.theme.Ink
import org.counsellingcell.lms.ui.theme.Petrol
import org.counsellingcell.lms.ui.theme.Sky
import java.io.File
import java.text.DateFormat
import java.util.Date

const val COURSE_NAME = "Certificate in University Counselling Practice"
const val COURSE_SCOPE = "120 hours of instruction and 30 hours of supervised mentorship"
const val ISSUER = "University Counselling Cell"

fun certDate(t: Long): String = DateFormat.getDateInstance(DateFormat.LONG).format(Date(t))

@Composable
fun CertificateScreen(vm: AppViewModel, onBack: () -> Unit) {
    val user by vm.user.collectAsStateWithLifecycle()
    val exams by vm.examAttempts.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val best = exams.filter { it.passed }.maxByOrNull { it.takenAt }
    Scaffold(topBar = { LmsTopBar("Certificate", onBack) }) { pad ->
        val u = user
        if (u == null || best == null) {
            Box(Modifier.padding(pad).padding(24.dp)) { Text("You have not passed the certification exam yet.") }
            return@Scaffold
        }
        Column(Modifier.padding(pad).fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Card(
                Modifier.fillMaxWidth(),
                border = BorderStroke(3.dp, Petrol),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            ) {
                Column(Modifier.padding(22.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(Icons.Filled.WorkspacePremium, null, tint = Coral, modifier = Modifier.size(48.dp))
                    Text("CERTIFICATE OF COMPLETION", color = Petrol, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
                    Spacer(Modifier.height(14.dp))
                    Text("This certifies that", style = MaterialTheme.typography.bodyMedium)
                    Text(u.fullName, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
                    Text("${u.profession} · ${u.institution}", style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center)
                    Spacer(Modifier.height(12.dp))
                    Text("has completed", style = MaterialTheme.typography.bodyMedium)
                    Text(COURSE_NAME, style = MaterialTheme.typography.titleLarge, color = Petrol, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center)
                    Text(COURSE_SCOPE, style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center)
                    Spacer(Modifier.height(12.dp))
                    Text("Certification exam: ${best.score}/${best.total} (${best.score * 100 / best.total}%)", style = MaterialTheme.typography.bodyMedium)
                    Text("Issued ${certDate(best.takenAt)} by the $ISSUER", style = MaterialTheme.typography.bodySmall)
                    Text("Certificate ID ${best.certificateId}", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
            Spacer(Modifier.height(16.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = { shareCertificate(context, u, best) }) {
                    Icon(Icons.Filled.Share, null); Text("  Save or share PDF")
                }
            }
            Spacer(Modifier.height(12.dp))
            Text(
                "This certificate records completion of a professional development course. It is not a licence to practise.",
                style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

/** Draws the certificate as an A4 landscape PDF. */
fun certificatePdf(context: Context, user: User, exam: ExamAttempt): File {
    val w = 842; val h = 595
    val doc = PdfDocument()
    val page = doc.startPage(PdfDocument.PageInfo.Builder(w, h, 1).create())
    val cv = page.canvas
    val petrol = Petrol.toArgb(); val coral = Coral.toArgb(); val ink = Ink.toArgb(); val sky = Sky.toArgb()

    val frame = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; color = petrol; strokeWidth = 10f }
    cv.drawRect(RectF(20f, 20f, w - 20f, h - 20f), frame)
    frame.strokeWidth = 2f; frame.color = sky
    cv.drawRect(RectF(36f, 36f, w - 36f, h - 36f), frame)
    val bar = Paint().apply { color = coral }
    cv.drawRect(w / 2f - 60f, 70f, w / 2f + 60f, 76f, bar)

    fun text(s: String, y: Float, size: Float, color: Int = ink, bold: Boolean = false, italic: Boolean = false) {
        val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = color; textSize = size; textAlign = Paint.Align.CENTER
            typeface = Typeface.create(Typeface.SERIF, when {
                bold && italic -> Typeface.BOLD_ITALIC; bold -> Typeface.BOLD; italic -> Typeface.ITALIC; else -> Typeface.NORMAL
            })
        }
        // shrink long lines to fit inside the frame
        while (p.measureText(s) > w - 120 && p.textSize > 8) p.textSize -= 1f
        cv.drawText(s, w / 2f, y, p)
    }
    text("CERTIFICATE OF COMPLETION", 116f, 30f, petrol, bold = true)
    text("This certifies that", 168f, 16f, italic = true)
    text(user.fullName, 222f, 38f, ink, bold = true)
    text("${user.profession}, ${user.institution}", 254f, 15f)
    text("has successfully completed", 300f, 16f, italic = true)
    text(COURSE_NAME, 342f, 24f, petrol, bold = true)
    text(COURSE_SCOPE, 372f, 15f)
    text("Foundations · Assessment & diagnosis · De-escalation & crisis intervention · Depression & anxiety · Suicide risk, prevention & postvention · Interpersonal relationship (IPR) issues", 398f, 11f)
    text("and passed the course certification exam with ${exam.score}/${exam.total} (${exam.score * 100 / exam.total}%).", 430f, 15f)

    val line = Paint().apply { color = ink; strokeWidth = 1f }
    cv.drawLine(120f, 500f, 320f, 500f, line)
    cv.drawLine(w - 320f, 500f, w - 120f, 500f, line)
    val small = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = ink; textSize = 12f; textAlign = Paint.Align.CENTER }
    cv.drawText(certDate(exam.takenAt), 220f, 494f, small)
    cv.drawText("Date of issue", 220f, 516f, small)
    cv.drawText(ISSUER, w - 220f, 494f, small)
    cv.drawText("Issued by", w - 220f, 516f, small)
    small.textSize = 10f; small.color = petrol
    cv.drawText("Certificate ID ${exam.certificateId}", w / 2f, 548f, small)
    small.color = ink; small.textSize = 8f
    cv.drawText("Records completion of a professional development course. Not a licence to practise.", w / 2f, 562f, small)
    doc.finishPage(page)

    val dir = File(context.cacheDir, "certificates").apply { mkdirs() }
    val file = File(dir, "certificate-${exam.certificateId}.pdf")
    file.outputStream().use { doc.writeTo(it) }
    doc.close()
    return file
}

fun shareCertificate(context: Context, user: User, exam: ExamAttempt) {
    val file = certificatePdf(context, user, exam)
    val uri = FileProvider.getUriForFile(context, "${context.packageName}.files", file)
    val send = Intent(Intent.ACTION_SEND).apply {
        type = "application/pdf"
        putExtra(Intent.EXTRA_STREAM, uri)
        putExtra(Intent.EXTRA_SUBJECT, "Certificate · $COURSE_NAME")
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    context.startActivity(Intent.createChooser(send, "Save or share certificate"))
}
