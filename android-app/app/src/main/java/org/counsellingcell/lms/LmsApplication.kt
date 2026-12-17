package org.counsellingcell.lms

import android.app.Application
import org.counsellingcell.lms.data.AuthRepository
import org.counsellingcell.lms.data.LmsDatabase
import org.counsellingcell.lms.data.Session

class LmsApplication : Application() {
    val database by lazy { LmsDatabase.build(this) }
    val session by lazy { Session(this) }
    val auth by lazy { AuthRepository(database.users(), session) }
}
