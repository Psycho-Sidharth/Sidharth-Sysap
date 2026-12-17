package org.counsellingcell.lms.data

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Index
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "users", indices = [Index(value = ["email"], unique = true)])
data class User(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val fullName: String,
    val email: String,
    val profession: String,
    val institution: String,
    val passwordHash: String,
    val salt: String,
    val createdAt: Long = System.currentTimeMillis(),
)

@Entity(tableName = "progress", primaryKeys = ["userId", "pageId"])
data class Progress(val userId: Long, val pageId: String, val completedAt: Long = System.currentTimeMillis())

@Entity(tableName = "quiz_attempts")
data class QuizAttempt(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val userId: Long,
    val module: Int,
    val score: Int,
    val total: Int,
    val passed: Boolean,
    val takenAt: Long = System.currentTimeMillis(),
)

@Entity(tableName = "exam_attempts")
data class ExamAttempt(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val userId: Long,
    val score: Int,
    val total: Int,
    val passed: Boolean,
    val certificateId: String?,
    val takenAt: Long = System.currentTimeMillis(),
)

@Dao
interface UserDao {
    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insert(user: User): Long

    @Query("SELECT * FROM users WHERE email = :email LIMIT 1")
    suspend fun byEmail(email: String): User?

    @Query("SELECT * FROM users WHERE id = :id")
    fun observe(id: Long): Flow<User?>
}

@Dao
interface ProgressDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun mark(p: Progress)

    @Query("DELETE FROM progress WHERE userId = :userId AND pageId = :pageId")
    suspend fun unmark(userId: Long, pageId: String)

    @Query("SELECT pageId FROM progress WHERE userId = :userId")
    fun completed(userId: Long): Flow<List<String>>
}

@Dao
interface AttemptDao {
    @Insert
    suspend fun addQuiz(a: QuizAttempt)

    @Query("SELECT * FROM quiz_attempts WHERE userId = :userId ORDER BY takenAt DESC")
    fun quizzes(userId: Long): Flow<List<QuizAttempt>>

    @Insert
    suspend fun addExam(a: ExamAttempt)

    @Query("SELECT * FROM exam_attempts WHERE userId = :userId ORDER BY takenAt DESC")
    fun exams(userId: Long): Flow<List<ExamAttempt>>
}

@Database(entities = [User::class, Progress::class, QuizAttempt::class, ExamAttempt::class], version = 1, exportSchema = false)
abstract class LmsDatabase : RoomDatabase() {
    abstract fun users(): UserDao
    abstract fun progress(): ProgressDao
    abstract fun attempts(): AttemptDao

    companion object {
        fun build(context: Context): LmsDatabase =
            Room.databaseBuilder(context, LmsDatabase::class.java, "lms.db").build()
    }
}
