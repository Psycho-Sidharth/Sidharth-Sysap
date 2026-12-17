package org.counsellingcell.lms.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument

private object Routes {
    const val LOGIN = "login"
    const val REGISTER = "register"
    const val HOME = "home"
    const val MODULE = "module/{n}"
    const val PAGE = "page/{id}"
    const val EXPLAINER = "explainer/{id}"
    const val VIDEO = "video/{id}"
    const val QUIZ = "quiz/{n}"
    const val EXAM = "exam"
    const val CERT = "certificate"
    const val PROFILE = "profile"
    const val SEARCH = "search"
}

private fun NavHostController.goHomeClearing() = navigate(Routes.HOME) { popUpTo(graph.id) { inclusive = true } }
private fun NavHostController.goLoginClearing() = navigate(Routes.LOGIN) { popUpTo(graph.id) { inclusive = true } }

@Composable
fun LmsNavHost(vm: AppViewModel = viewModel()) {
    val nav = rememberNavController()
    val userId by vm.userId.collectAsStateWithLifecycle()
    val start = remember { if (vm.userId.value >= 0) Routes.HOME else Routes.LOGIN }

    // Signing in or creating an account moves to the dashboard.
    LaunchedEffect(userId) {
        val at = nav.currentDestination?.route
        if (userId >= 0 && (at == Routes.LOGIN || at == Routes.REGISTER)) nav.goHomeClearing()
    }

    val back: () -> Unit = { nav.popBackStack() }
    NavHost(nav, startDestination = start) {
        composable(Routes.LOGIN) { LoginScreen(vm, onRegister = { nav.navigate(Routes.REGISTER) }) }
        composable(Routes.REGISTER) { RegisterScreen(vm, onLogin = { if (!nav.popBackStack()) nav.navigate(Routes.LOGIN) }) }
        composable(Routes.HOME) {
            HomeScreen(
                vm,
                onModule = { nav.navigate("module/$it") },
                onPage = { nav.navigate("page/$it") },
                onExam = { nav.navigate(Routes.EXAM) },
                onCertificate = { nav.navigate(Routes.CERT) },
                onProfile = { nav.navigate(Routes.PROFILE) },
                onSearch = { nav.navigate(Routes.SEARCH) },
            )
        }
        composable(Routes.MODULE, listOf(navArgument("n") { type = NavType.IntType })) { e ->
            val n = e.arguments?.getInt("n") ?: 1
            ModuleScreen(vm, n, back, onPage = { nav.navigate("page/$it") }, onQuiz = { nav.navigate("quiz/$n") })
        }
        composable(Routes.PAGE) { e ->
            val id = e.arguments?.getString("id").orEmpty()
            PageScreen(
                vm, id, back,
                onPage = { nav.navigate("page/$it") },
                onExplainer = { nav.navigate("explainer/$it") },
                onVideo = { nav.navigate("video/$it") },
            )
        }
        composable(Routes.EXPLAINER) { e -> ExplainerScreen(vm, e.arguments?.getString("id").orEmpty(), back) }
        composable(Routes.VIDEO) { e -> VideoScreen(vm, e.arguments?.getString("id").orEmpty(), back) }
        composable(Routes.QUIZ, listOf(navArgument("n") { type = NavType.IntType })) { e ->
            QuizScreen(vm, e.arguments?.getInt("n") ?: 1, back)
        }
        composable(Routes.EXAM) {
            ExamScreen(vm, onBack = back, onCertificate = { nav.navigate(Routes.CERT) { popUpTo(Routes.HOME) } })
        }
        composable(Routes.CERT) { CertificateScreen(vm, back) }
        composable(Routes.PROFILE) { ProfileScreen(vm, back, onCertificate = { nav.navigate(Routes.CERT) }, onLoggedOut = { nav.goLoginClearing() }) }
        composable(Routes.SEARCH) { SearchScreen(vm, back, onPage = { nav.navigate("page/$it") }) }
    }
}
