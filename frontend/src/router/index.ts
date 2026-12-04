import { createRouter, createWebHistory } from "@ionic/vue-router";
import type { RouteRecordRaw } from "vue-router";
import { auth } from "@/services/firebase";
import TabsPage from "@/views/TabsPage.vue";

const routes: RouteRecordRaw[] = [
  {
    path: "/login",
    component: () => import("@/views/LoginPage.vue"),
  },
  {
    path: "/",
    redirect: "/tabs/taches",
  },
  {
    path: "/tabs",
    component: TabsPage,
    meta: { requiresAuth: true },
    children: [
      {
        path: "",
        redirect: "/tabs/taches",
      },
      {
        path: "taches",
        component: () => import("@/views/ProjetPage.vue"),
      },
      {
        path: "projets",
        component: () => import("@/views/ProjetsListePage.vue"),
      },
      {
        path: "projets/:id",
        component: () => import("@/views/TachesPage.vue"),
      },
    ],
  },
  {
    path: "/test-notifications",
    component: () => import("@/views/TestNotificationsPage.vue"),
    meta: { requiresAuth: true },
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

const redirectionSure = (valeur: unknown) => {
  if (
    typeof valeur === "string" &&
    valeur.startsWith("/") &&
    !valeur.startsWith("//")
  ) {
    return valeur;
  }

  return "/tabs/taches";
};

router.beforeEach(async (to) => {
  // Attendre la restauration de la session Firebase avant de décider.
  await auth.authStateReady();

  const estConnecte = Boolean(auth.currentUser);

  if (to.path === "/login") {
    return estConnecte ? redirectionSure(to.query.redirect) : true;
  }

  if (to.matched.some((record) => record.meta.requiresAuth) && !estConnecte) {
    return {
      path: "/login",
      query: { redirect: to.fullPath },
    };
  }

  return true;
});

export default router;
