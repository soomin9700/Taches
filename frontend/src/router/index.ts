import { createRouter, createWebHistory } from "@ionic/vue-router";
import type { RouteRecordRaw } from "vue-router";
import TabsPage from "@/views/TabsPage.vue";

const routes: RouteRecordRaw[] = [
  {
    path: "/",
    redirect: "/tabs/taches",
  },
  {
    path: "/tabs",
    component: TabsPage,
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
  },
];

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});
