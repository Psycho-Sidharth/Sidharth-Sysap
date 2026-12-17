package org.counsellingcell.lms.data

import android.content.Context
import android.database.sqlite.SQLiteConstraintException
import android.util.Base64
import java.security.MessageDigest
import java.security.SecureRandom
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

/** Passwords are stored only as salted PBKDF2-SHA256 hashes. */
object Passwords {
    private const val ITERATIONS = 120_000
    private const val KEY_BITS = 256

    fun newSalt(): String {
        val b = ByteArray(16).also { SecureRandom().nextBytes(it) }
        return Base64.encodeToString(b, Base64.NO_WRAP)
    }

    fun hash(password: String, salt: String): String {
        val spec = PBEKeySpec(password.toCharArray(), Base64.decode(salt, Base64.NO_WRAP), ITERATIONS, KEY_BITS)
        val key = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
        spec.clearPassword()
        return Base64.encodeToString(key, Base64.NO_WRAP)
    }

    fun matches(password: String, salt: String, expected: String): Boolean =
        MessageDigest.isEqual(hash(password, salt).toByteArray(), expected.toByteArray())
}

/** Remembers who is signed in on this device. */
class Session(context: Context) {
    private val prefs = context.getSharedPreferences("session", Context.MODE_PRIVATE)
    var userId: Long
        get() = prefs.getLong("userId", -1L)
        set(v) = prefs.edit().putLong("userId", v).apply()

    fun clear() = prefs.edit().remove("userId").apply()
}

sealed interface AuthResult {
    data class Ok(val user: User) : AuthResult
    data class Error(val message: String) : AuthResult
}

data class Registration(
    val fullName: String,
    val email: String,
    val profession: String,
    val institution: String,
    val password: String,
    val confirm: String,
    val accepted: Boolean,
)

object Validation {
    private val EMAIL = Regex("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")

    fun email(e: String) = EMAIL.matches(e.trim())

    /** Returns a message for the first problem, or null when the form is valid. */
    fun registration(r: Registration): String? = when {
        r.fullName.trim().length < 3 -> "Enter your full name as it should appear on your certificate."
        !email(r.email) -> "Enter a valid email address."
        r.profession.isBlank() -> "Choose your profession."
        r.institution.trim().length < 2 -> "Enter your university or institution."
        r.password.length < 8 -> "Use a password of at least 8 characters."
        !r.password.any { it.isLetter() } || !r.password.any { it.isDigit() } -> "Use at least one letter and one number in your password."
        r.password != r.confirm -> "The two passwords do not match."
        !r.accepted -> "Please confirm you have read the training notice."
        else -> null
    }
}

class AuthRepository(private val users: UserDao, private val session: Session) {

    suspend fun register(r: Registration): AuthResult {
        Validation.registration(r)?.let { return AuthResult.Error(it) }
        val email = r.email.trim().lowercase()
        if (users.byEmail(email) != null) return AuthResult.Error("An account with this email already exists. Sign in instead.")
        val salt = Passwords.newSalt()
        val user = User(
            fullName = r.fullName.trim(), email = email, profession = r.profession,
            institution = r.institution.trim(), passwordHash = Passwords.hash(r.password, salt), salt = salt,
        )
        return try {
            val id = users.insert(user)
            session.userId = id
            AuthResult.Ok(user.copy(id = id))
        } catch (e: SQLiteConstraintException) {
            AuthResult.Error("An account with this email already exists. Sign in instead.")
        }
    }

    suspend fun login(email: String, password: String): AuthResult {
        val u = users.byEmail(email.trim().lowercase())
            ?: return AuthResult.Error("No account found for this email. Create one first.")
        if (!Passwords.matches(password, u.salt, u.passwordHash)) return AuthResult.Error("Incorrect password.")
        session.userId = u.id
        return AuthResult.Ok(u)
    }

    fun logout() = session.clear()
}
