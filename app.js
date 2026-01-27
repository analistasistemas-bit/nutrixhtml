/**
 * Nutrixo — Vanilla HTML/CSS/JS
 * Conversão do protótipo React para SPA simples (sem build).
 * Observação: funcionalidades que no React eram "simuladas" (IA, câmera real, OCR, etc.)
 * continuam simuladas para fins de UI/fluxo.
 */

const state = {
  activeTab: "dashboard",
  // Auth (prototype-ready for real integration)
  isAuthenticated: false,
  authLoading: false,
  authError: "",
  loginEmail: "",
  loginPassword: "",
  loginShowPassword: false,
  loginTouched: { email: false, password: false },
  loginForgotSent: false,
  loginAutoFocused: false,
  loginRefocusPassword: false,

  // Current user (available after login)
  currentUser: null, // { name, email, photoUrl? }

  // Profile UI
  profileOpen: false,
  profileSheetOpen: false,
  profileNotifOpen: false,
  isMenuOpen: false,

  // Notifications (bell)
  notifications: [],           // {id, tabId, icon, title, desc, unread}
  notificationsOpen: false,
  notificationsSheetOpen: false,
  labsView: "resumo",
  measuresView: "resumo",
  planView: "cronograma",
  labsSearch: "",
  labsHistory: [],
  planFileName: null,

  uploadedFile: null,
  analysisResult: null,

  dailyCalories: 2000,
  consumedCalories: 850,

  planUploaded: false,
  recipeSuggestions: [],

  measurementsUploaded: false,
  measurementsFile: null,
  measurementsSummary: null,
  measurementsHistory: [],

  showMealTypeSelector: false,
  selectedMealType: "",
  mealLog: [
    { id: 1, type: "Café da manhã", calories: 350, time: "08:30", emoji: "☕" },
    { id: 2, type: "Almoço", calories: 500, time: "13:15", emoji: "🍱" },
    { id: 3, type: "Lanche", calories: 0, time: "16:00", emoji: "🍎" }
  ],

  macroNutrients: {
    protein: { consumed: 78, goal: 120, unit: "g" },
    carbs: { consumed: 156, goal: 250, unit: "g" },
    fats: { consumed: 42, goal: 65, unit: "g" }
  },

  showProgressSubmenu: "biomarkers",

  showChatbot: false,
  chatMessages: [
    { id: 1, type: "ai", message: "Olá! Sou seu assistente de saúde Nutrixo. Como posso ajudar você hoje? 💡" }
  ]
};

// Tabs (menu) — organização semântica por intenção do usuário.
// Observação: esta estrutura NÃO altera o layout/estilo. O menu continua linear/horizontal.
// Preparado para evoluções futuras (badges, destaque inteligente, submenus, etc.).
const tabs = [
  // Visão Geral
  { id: "dashboard", label: "Dashboard", emoji: "📊", category: "overview", order: 1 },

  // Saúde
  { id: "labs", label: "Exames", emoji: "🧪", category: "health", order: 2 },
  { id: "measures", label: "Medidas", emoji: "📏", category: "health", order: 3 },
  { id: "progress", label: "Progresso", emoji: "📈", category: "health", order: 4 },

  // Nutrição
  { id: "nutrition-plan", label: "Plano Alimentar", emoji: "🍽️", category: "nutrition", order: 5 },
  { id: "food", label: "Alimentação", emoji: "🥗", category: "nutrition", order: 6 },
];

/* ---------------- Notifications (Bell) ---------------- */
function buildNotifications() {
  // Sempre recalcula para refletir o estado atual (sem poluir o menu).
  const list = [];
  // Exames: alertas se houver marcador fora do normal
  const r = state.analysisResult;
  const labsAlerts = r ? ["vitaminD", "iron", "cholesterol"].reduce((acc, k) => {
    const it = r[k];
    if (!it || !it.status) return acc;
    return acc + (it.status !== "normal" ? 1 : 0);
  }, 0) : 0;
  if (labsAlerts) {
    list.push({
      id: "labs-alerts",
      tabId: "labs",
      icon: "🧪",
      title: "Exames",
      desc: `${labsAlerts} marcador(es) fora do normal`,
      unread: true
    });
  }

  // Plano: atualizado se importado
  if (state.planUploaded) {
    list.push({
      id: "plan-updated",
      tabId: "nutrition-plan",
      icon: "🍽️",
      title: "Plano alimentar",
      desc: "Plano importado e pronto para uso",
      unread: true
    });
  }

  // Alimentação: kcal restantes se meta existir
  const goal = Number(state.dailyCalories || 0);
  if (goal) {
    const cons = Number(state.consumedCalories || 0);
    const remaining = Math.max(0, Math.round(goal - cons));
    list.push({
      id: "food-kcal",
      tabId: "food",
      icon: "🥗",
      title: "Alimentação",
      desc: `${remaining} kcal restantes hoje`,
      unread: true
    });
  }

  // Progresso: tendência (se houver histórico suficiente)
  const hist = Array.isArray(state.measurementsHistory) ? state.measurementsHistory : [];
  const nums = hist.map(h => Number(h.weight || h.peso || NaN)).filter(n => Number.isFinite(n));
  if (nums.length >= 2) {
    const prev = nums[nums.length - 2];
    const last = nums[nums.length - 1];
    if (prev > 0) {
      const pct = Math.round(((last - prev) / prev) * 100);
      const sign = pct > 0 ? "+" : "";
      list.push({
        id: "progress-trend",
        tabId: "progress",
        icon: "📈",
        title: "Progresso",
        desc: `Tendência ${sign}${pct}% vs medição anterior`,
        unread: true
      });
    }
  }

  // Preserva "lidas" (se existir)
  const read = new Set((state.notifications || []).filter(n => !n.unread).map(n => n.id));
  return list.map(n => read.has(n.id) ? { ...n, unread: false } : n);
}

function getUnreadCount() {
  return (state.notifications || []).filter(n => n.unread).length;
}

function openNotifications() {
  // recalcula sempre ao abrir para refletir estado atual
  state.notifications = buildNotifications();
  const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
  if (isDesktop) {
    setState({ notificationsOpen: true, notificationsSheetOpen: false });
  } else {
    setState({ notificationsOpen: false, notificationsSheetOpen: true });
  }
}

function closeNotifications() {
  setState({ notificationsOpen: false, notificationsSheetOpen: false });
}

function markNotificationRead(id) {
  const next = (state.notifications || []).map(n => n.id === id ? { ...n, unread: false } : n);
  setState({ notifications: next });
}

function onNotificationClick(tabId, notifId) {
  markNotificationRead(notifId);
  setState({ activeTab: tabId, isMenuOpen: false });
  closeNotifications();
}
/* ---------------- End Notifications ---------------- */




const healthMetrics = [
  { name: "Vitamina D", value: "28 ng/mL", status: "Abaixo do normal", emoji: "💊" },
  { name: "Ferro", value: "120 µg/dL", status: "Normal", emoji: "🩸" },
  { name: "Colesterol", value: "220 mg/dL", status: "Acima do normal", emoji: "⚠️" }
];

const recentInsights = [
  { id: 1, title: "Níveis de Ferro", description: "Seus níveis de ferro estão dentro da faixa ótima. Continue com alimentos ricos em ferro.", type: "positive" },
  { id: 2, title: "Dica do Dia", description: "Adicione mais proteína no almoço para atingir sua meta diária.", type: "tip" },
  { id: 3, title: "Vitamina D", description: "Seus níveis de vitamina D estão abaixo do ideal. Considere suplementação e exposição ao sol.", type: "warning" }
];

const examHistory = [
  { id: 1, date: "14/01/2024", status: "Atenção", optimal: 2, attention: 1, improve: 1 },
  { id: 2, date: "19/10/2023", status: "Ótimo", optimal: 3, attention: 1, improve: 0 },
  { id: 3, date: "09/07/2023", status: "Melhorar", optimal: 1, attention: 2, improve: 1 }
];

const biomarkerTrends = [
  {
    id: 1, name: "Colesterol Total", reference: "< 200 mg/dL", current: "210 mg/dL", trend: "Melhorando",
    values: [{ value: 230, date: "2023-07" }, { value: 215, date: "2023-10" }, { value: 210, date: "2024-01" }]
  },
  {
    id: 2, name: "Glicose", reference: "< 100 mg/dL", current: "95 mg/dL", trend: "Estável",
    values: [{ value: 98, date: "2023-07" }, { value: 96, date: "2023-10" }, { value: 95, date: "2024-01" }]
  },
  {
    id: 3, name: "Hemoglobina", reference: "12-16 g/dL", current: "14.2 g/dL", trend: "Ótimo",
    values: [{ value: 13.8, date: "2023-07" }, { value: 14.0, date: "2023-10" }, { value: 14.2, date: "2024-01" }]
  }
];

function uid() { return Date.now() + Math.floor(Math.random() * 1000); }

function setState(patch) {
  Object.assign(state, patch);
  render();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function statusBadge(status) {
  const s = status.toLowerCase();
  if (s.includes("abaixo") || s.includes("acima")) return `<span class="badge bad">${escapeHtml(status)}</span>`;
  if (s.includes("atenção")) return `<span class="badge warn">${escapeHtml(status)}</span>`;
  return `<span class="badge ok">${escapeHtml(status)}</span>`;
}

function mealEmoji(type) {
  switch (type) {
    case "Café da manhã": return "☕";
    case "Almoço": return "🍱";
    case "Jantar": return "🌙";
    case "Lanche": return "🍎";

    case "reanalyze-lab":
      if (state.uploadedFile) simulateLabAnalysis();
      break;

    case "reset-plan":
      setState({ planUploaded: false, planView: "cronograma", recipeSuggestions: [], planFileName: null });
      break;

    default: return "🍽️";
  }
}

function totalTodayCalories() {
  return state.mealLog.reduce((sum, m) => sum + (m.calories || 0), 0);
}

function pct(a, b) {
  if (!b) return 0;
  const p = Math.max(0, Math.min(100, (a / b) * 100));
  return p;
}


function notificationsLayer() {
  // Desktop popover (anchored) + Mobile sheet (bottom)
  const unread = getUnreadCount();
  const items = (state.notifications || []);

  const list = items.length ? items.map(n => `
    <div class="notif-item ${n.unread ? 'unread' : ''}">
      <div class="ni-ico" aria-hidden="true">${n.icon}</div>
      <div class="ni-body">
        <div class="ni-title">${escapeHtml(n.title)}</div>
        <div class="ni-desc">${escapeHtml(n.desc)}</div>
      </div>
      <button class="ni-action" data-action="open-notif" data-tab="${escapeHtml(n.tabId)}" data-id="${escapeHtml(n.id)}">Ver</button>
    </div>
  `).join("") : `
    <div class="notif-empty">
      <div class="ne-ico" aria-hidden="true">✅</div>
      <div>
        <div class="ni-title">Tudo em dia</div>
        <div class="ni-desc">Nenhuma notificação relevante no momento.</div>
      </div>
    </div>
  `;

  // Desktop popover
  const popover = `
    <div class="notifications-popover ${state.notificationsOpen ? 'open' : ''}" role="dialog" aria-label="Notificações" aria-modal="false">
      <div class="np-head">
        <div class="np-title">Notificações</div>
        <button class="np-close" data-action="close-notifications" aria-label="Fechar">✕</button>
      </div>
      <div class="np-body" tabindex="0">
        ${list}
      </div>
    </div>
  `;

  // Mobile sheet
  const sheet = `
    <div class="notif-overlay ${state.notificationsSheetOpen ? 'open' : ''}" data-action="close-notifications" aria-hidden="${state.notificationsSheetOpen ? 'false' : 'true'}"></div>
    <div class="notif-sheet ${state.notificationsSheetOpen ? 'open' : ''}" role="dialog" aria-label="Notificações" aria-modal="true">
      <div class="ns-handle" aria-hidden="true"></div>
      <div class="np-head">
        <div class="np-title">Notificações</div>
        <button class="np-close" data-action="close-notifications" aria-label="Fechar">Fechar</button>
      </div>
      <div class="np-body" tabindex="0">
        ${list}
      </div>
    </div>
  `;

  return `${popover}${sheet}`;
}



/* ---------------- Auth UI ---------------- */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(String(email || "").trim());
}
function isValidPassword(pw) {
  return String(pw || "").trim().length >= 6;
}
function inputField({ id, label, type, placeholder, value, action, inputmode = "text", autocomplete = "", error = "", rightActionHtml = "" }) {
  const describedBy = error ? `${id}-err` : "";
  return `
    <div class="form-field">
      <label for="${id}">${escapeHtml(label)}</label>
      <div class="input-wrap">
        <input
          id="${id}"
          type="${type}"
          value="${escapeHtml(value || "")}"
          placeholder="${escapeHtml(placeholder || "")}"
          data-action="${action}"
          ${inputmode ? `inputmode="${inputmode}"` : ""}
          ${autocomplete ? `autocomplete="${autocomplete}"` : ""}
          aria-invalid="${error ? "true" : "false"}"
          ${describedBy ? `aria-describedby="${describedBy}"` : ""}
        />
        ${rightActionHtml || ""}
      </div>
      ${error ? `<div id="${id}-err" class="field-error" role="status">${escapeHtml(error)}</div>` : ``}
    </div>
  `;
}

function loginScreen() {
  const emailOk = isValidEmail(state.loginEmail);
  const passOk = isValidPassword(state.loginPassword);

  const emailErr = state.loginTouched.email && !emailOk ? "Informe um e-mail válido." : "";
  const passErr = state.loginTouched.password && !passOk ? "Use no mínimo 6 caracteres." : "";

  const canSubmit = emailOk && passOk && !state.authLoading;

  const pwdToggle = `
    <button class="pwd-toggle" type="button" data-action="toggle-password" aria-label="${state.loginShowPassword ? "Ocultar senha" : "Mostrar senha"}">
      ${state.loginShowPassword ? "Ocultar" : "Mostrar"}
    </button>
  `;

  return `
    <div class="auth-page">
      <div class="auth-bg"></div>

      <div class="auth-card" role="region" aria-label="Login">
        <div class="auth-brand">
          <div class="auth-logo" aria-hidden="true">N</div>
          <div class="auth-brand-text">
            <div class="auth-name">Nutrixo</div>
            <div class="auth-tag">Healthtech • Clínica • Inteligente</div>
          </div>
        </div>

        <div class="auth-head">
          <h1>Entrar na sua conta</h1>
          <p>Acompanhe sua saúde de forma inteligente, com privacidade e clareza.</p>
        </div>

        ${state.authError ? `<div class="auth-error" role="status" aria-live="polite">${escapeHtml(state.authError)}</div>` : ``}
        ${state.loginForgotSent ? `<div class="auth-success" role="status" aria-live="polite">Se existir uma conta com esse e-mail, enviamos instruções de recuperação.</div>` : ``}

        <form class="auth-form" data-action="noop" onsubmit="return false;">
          ${inputField({
    id: "loginEmail",
    label: "E-mail",
    type: "email",
    placeholder: "seuemail@exemplo.com",
    value: state.loginEmail,
    action: "login-email",
    inputmode: "email",
    autocomplete: "email",
    error: emailErr
  })}

          ${inputField({
    id: "loginPassword",
    label: "Senha",
    type: state.loginShowPassword ? "text" : "password",
    placeholder: "Digite sua senha",
    value: state.loginPassword,
    action: "login-password",
    autocomplete: "current-password",
    error: passErr,
    rightActionHtml: pwdToggle
  })}

          <div class="auth-row">
            <button class="link-btn" type="button" data-action="forgot-password" aria-label="Esqueci minha senha">
              Esqueci minha senha
            </button>
          </div>

          <button class="primary-btn" type="button" data-action="submit-login" ${canSubmit ? "" : "disabled"} aria-label="Entrar">
            ${state.authLoading ? `<span class="spinner" aria-hidden="true"></span> Entrando...` : "Entrar"}
          </button>

          <div class="auth-foot">
            <span>Novo por aqui?</span>
            <button class="link-btn" type="button" data-action="create-account" aria-label="Criar conta">
              Criar conta
            </button>
          </div>

          <div class="auth-demo">
            <div class="demo-label">Conta de demonstração</div>
            <div class="demo-cred"><span>demo@nutrixo.com</span><span>nutrixo123</span></div>
          </div>
        </form>
      </div>
    </div>
  `;
}


function updateLoginUI(root) {
  if (!root) root = document.getElementById("app");
  if (!root) return;

  const emailOk = isValidEmail(state.loginEmail);
  const passOk = isValidPassword(state.loginPassword);

  // inline field errors
  const emailErr = state.loginTouched.email && !emailOk ? "Informe um e-mail válido." : "";
  const passErr = state.loginTouched.password && !passOk ? "Use no mínimo 6 caracteres." : "";

  const emailErrEl = root.querySelector("#loginEmail-err");
  const passErrEl = root.querySelector("#loginPassword-err");

  // ensure error containers exist (created only when error). We won't create new layout; we just re-render errors minimally by toggling.
  const emailField = root.querySelector("#loginEmail")?.closest(".form-field");
  const passField = root.querySelector("#loginPassword")?.closest(".form-field");

  function setErr(field, id, msg) {
    if (!field) return;
    let el = field.querySelector("#" + id);
    if (msg) {
      if (!el) {
        el = document.createElement("div");
        el.id = id;
        el.className = "field-error";
        el.setAttribute("role", "status");
        field.appendChild(el);
      }
      el.textContent = msg;
      const inp = field.querySelector("input");
      if (inp) {
        inp.setAttribute("aria-invalid", "true");
        inp.setAttribute("aria-describedby", id);
      }
    } else {
      if (el) el.remove();
      const inp = field.querySelector("input");
      if (inp) {
        inp.setAttribute("aria-invalid", "false");
        inp.removeAttribute("aria-describedby");
      }
    }
  }

  setErr(emailField, "loginEmail-err", emailErr);
  setErr(passField, "loginPassword-err", passErr);

  // button enable/disable
  const btn = root.querySelector('[data-action="submit-login"]');
  const canSubmit = emailOk && passOk && !state.authLoading;
  if (btn) {
    btn.toggleAttribute("disabled", !canSubmit);
  }
}

/* ---------------- End Auth UI ---------------- */

/* ---------------- Profile (User) ---------------- */
function getUserInitials(nameOrEmail) {
  const s = String(nameOrEmail || "").trim();
  if (!s) return "U";
  const parts = s.replace(/@.*/, "").split(/[.\s_-]+/).filter(Boolean);
  const a = (parts[0] || "U").charAt(0).toUpperCase();
  const b = (parts[1] || "").charAt(0).toUpperCase();
  return (a + b).trim() || a;
}

function shortUserName(user) {
  if (!user) return "";
  const name = String(user.name || "").trim();
  if (!name) return "";
  return name.split(/\s+/)[0];
}

function openProfile() {
  const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
  if (isDesktop) {
    setState({ profileOpen: true, profileSheetOpen: false });
  } else {
    setState({ profileOpen: false, profileSheetOpen: true });
  }
}

function closeProfile() {
  setState({ profileOpen: false, profileSheetOpen: false });
}

function logout() {
  setState({
    isAuthenticated: false,
    authLoading: false,
    authError: "",
    activeTab: "dashboard",
    currentUser: null,
    profileOpen: false,
    profileSheetOpen: false,
    loginAutoFocused: false,
    loginRefocusPassword: false,
    loginTouched: { email: false, password: false },
    loginForgotSent: false
  });
}



function profilePopover() {
  if (!state.isAuthenticated) return "";
  // Desktop only; on mobile this will be hidden by CSS.
  const u = state.currentUser || { name: "", email: state.loginEmail || "" };
  const initials = getUserInitials(u.name || u.email);
  const fullName = String(u.name || "").trim() || "Usuário";
  const email = String(u.email || "").trim() || String(state.loginEmail || "").trim();

  const unread = getUnreadCount();
  const items = (state.notifications || []);
  const list = items.length ? items.map(n => `
    <div class="notif-item ${n.unread ? 'unread' : ''}">
      <div class="ni-ico" aria-hidden="true">${n.icon}</div>
      <div class="ni-body">
        <div class="ni-title">${escapeHtml(n.title)}</div>
        <div class="ni-desc">${escapeHtml(n.desc)}</div>
      </div>
      <button type="button" class="ni-action" data-action="open-notif" data-tab="${escapeHtml(n.tabId)}" data-id="${escapeHtml(n.id)}">Ver</button>
    </div>
  `).join("") : `
    <div class="notif-empty">
      <div class="ne-ico" aria-hidden="true">✅</div>
      <div>
        <div class="ni-title">Tudo em dia</div>
        <div class="ni-desc">Nenhuma notificação relevante no momento.</div>
      </div>
    </div>
  `;

  const avatar = u.photoUrl
    ? `<img src="${escapeHtml(u.photoUrl)}" alt="${escapeHtml(fullName)}" class="p-avatar-img" />`
    : `<span class="p-avatar-initials" aria-hidden="true">${escapeHtml(initials)}</span>`;

  const notifToggle = `
    <button type="button" class="p-acc-btn" data-action="toggle-profile-notifs" aria-expanded="${state.profileNotifOpen ? "true" : "false"}" aria-label="Notificações">
      <span class="p-acc-left">
        <span class="p-acc-ico" aria-hidden="true">🔔</span>
        <span class="p-acc-label">Notificações</span>
      </span>
      <span class="p-acc-right">
        ${unread ? `<span class="p-badge" aria-label="${unread} notificações">${unread}</span>` : ``}
        <span class="p-acc-chevron" aria-hidden="true">${state.profileNotifOpen ? "▾" : "▸"}</span>
      </span>
    </button>
  `;

  const content = `
    <div class="p-card">
      <div class="p-head">
        <div class="p-avatar">${avatar}</div>
        <div class="p-meta">
          <div class="p-name">${escapeHtml(fullName)}</div>
          <div class="p-email">${escapeHtml(email)}</div>
        </div>
      </div>

      <div class="p-acc">
        ${notifToggle}
        <div class="p-acc-panel ${state.profileNotifOpen ? "open" : ""}">
          <div class="notif-list">
            ${list}
          </div>
        </div>
      </div>

      <div class="p-actions">
        <button type="button" class="p-logout" data-action="logout" aria-label="Logout">Sair da conta</button>
      </div>
    </div>
  `;

  return `
    <div class="profile-popover ${state.profileOpen ? 'open' : ''}" role="dialog" aria-label="Perfil do usuário" aria-modal="false">
      <div class="p-pop-head">
        <div class="p-pop-title">Conta</div>
        <button type="button" class="p-close" data-action="close-profile" aria-label="Fechar">✕</button>
      </div>
      <div class="p-pop-body" tabindex="0">
        ${content}
      </div>
    </div>
  `;
}

function profileSheetLayer() {
  if (!state.isAuthenticated) return "";
  const u = state.currentUser || { name: "", email: state.loginEmail || "" };
  const initials = getUserInitials(u.name || u.email);
  const fullName = String(u.name || "").trim() || "Usuário";
  const email = String(u.email || "").trim() || String(state.loginEmail || "").trim();

  const unread = getUnreadCount();
  const items = (state.notifications || []);
  const list = items.length ? items.map(n => `
    <div class="notif-item ${n.unread ? 'unread' : ''}">
      <div class="ni-ico" aria-hidden="true">${n.icon}</div>
      <div class="ni-body">
        <div class="ni-title">${escapeHtml(n.title)}</div>
        <div class="ni-desc">${escapeHtml(n.desc)}</div>
      </div>
      <button type="button" class="ni-action" data-action="open-notif" data-tab="${escapeHtml(n.tabId)}" data-id="${escapeHtml(n.id)}">Ver</button>
    </div>
  `).join("") : `
    <div class="notif-empty">
      <div class="ne-ico" aria-hidden="true">✅</div>
      <div>
        <div class="ni-title">Tudo em dia</div>
        <div class="ni-desc">Nenhuma notificação relevante no momento.</div>
      </div>
    </div>
  `;

  const avatar = u.photoUrl
    ? `<img src="${escapeHtml(u.photoUrl)}" alt="${escapeHtml(fullName)}" class="p-avatar-img" />`
    : `<span class="p-avatar-initials" aria-hidden="true">${escapeHtml(initials)}</span>`;

  const notifToggle = `
    <button type="button" class="p-acc-btn" data-action="toggle-profile-notifs" aria-expanded="${state.profileNotifOpen ? "true" : "false"}" aria-label="Notificações">
      <span class="p-acc-left">
        <span class="p-acc-ico" aria-hidden="true">🔔</span>
        <span class="p-acc-label">Notificações</span>
      </span>
      <span class="p-acc-right">
        ${unread ? `<span class="p-badge" aria-label="${unread} notificações">${unread}</span>` : ``}
        <span class="p-acc-chevron" aria-hidden="true">${state.profileNotifOpen ? "▾" : "▸"}</span>
      </span>
    </button>
  `;

  const content = `
    <div class="p-card">
      <div class="p-head">
        <div class="p-avatar">${avatar}</div>
        <div class="p-meta">
          <div class="p-name">${escapeHtml(fullName)}</div>
          <div class="p-email">${escapeHtml(email)}</div>
        </div>
      </div>

      <div class="p-acc">
        ${notifToggle}
        <div class="p-acc-panel ${state.profileNotifOpen ? "open" : ""}">
          <div class="notif-list">
            ${list}
          </div>
        </div>
      </div>

      <div class="p-actions">
        <button type="button" class="p-logout" data-action="logout" aria-label="Logout">Sair da conta</button>
      </div>
    </div>
  `;

  const sheet = `
    <div class="profile-overlay ${state.profileSheetOpen ? 'open' : ''}" data-action="close-profile" aria-hidden="${state.profileSheetOpen ? 'false' : 'true'}"></div>
    <div class="profile-sheet ${state.profileSheetOpen ? 'open' : ''}" role="dialog" aria-label="Perfil do usuário" aria-modal="true">
      <div class="ps-handle" aria-hidden="true"></div>
      <div class="p-pop-head">
        <div class="p-pop-title">Conta</div>
        <button type="button" class="p-close" data-action="close-profile" aria-label="Fechar">Fechar</button>
      </div>
      <div class="p-pop-body" tabindex="0">
        ${content}
      </div>
    </div>
  `;
  return sheet;
}


/* ---------------- End Profile ---------------- */




function profileButton() {
  const u = state.currentUser;
  const initials = getUserInitials(u?.name || u?.email || state.loginEmail);
  const nameShort = shortUserName(u);

  const avatarInner = u && u.photoUrl
    ? `<img src="${escapeHtml(u.photoUrl)}" alt="${escapeHtml(u.name || "Usuário")}" class="avatar-img" />`
    : `<span class="avatar-initials" aria-hidden="true">${escapeHtml(initials)}</span>`;

  return `
    <button type="button" class="icon-btn avatar-btn" aria-label="Perfil do usuário" data-action="toggle-profile" aria-haspopup="dialog">
      <span class="avatar">${avatarInner}</span>
      ${nameShort ? `<span class="avatar-name" aria-hidden="true">${escapeHtml(nameShort)}</span>` : ``}
    </button>
  `;
}

/* ---------------- UI (templates) ---------------- */

function header() {
  const navBtns = tabs.map(t => `
    <button class="tab-btn ${state.activeTab === t.id ? 'active' : ''}" data-action="tab" data-tab="${t.id}">
      <span class="icon-emoji">${t.emoji}</span>
      <span>${t.label}</span>
    </button>
  `).join("");

  return `
  <header class="header">
    <div class="container header-inner">
      <div class="brand">
        <div class="brand-badge">N</div>
        <div class="brand-title">Nutrixo <span aria-hidden="true">🧠</span></div>
      </div>

      <nav class="nav" aria-label="Navegação">
        <div class="nav-group">${navBtns}</div>
      </nav>

      <div class="header-actions">
        ${state.isAuthenticated ? profileButton() + profilePopover() : ``}
<button class="icon-btn" aria-label="Abrir menu" data-action="toggle-menu">
          ${state.isMenuOpen ? "✕" : "☰"}
        </button>
      </div>
    </div>

    <div class="container mobile-nav ${state.isMenuOpen ? 'open' : ''}">
      <div class="nav-group">
        ${tabs.map(t => `
          <button class="tab-btn ${state.activeTab === t.id ? 'active' : ''}" data-action="tab" data-tab="${t.id}">
            <span class="icon-emoji">${t.emoji}</span>
            <span>${t.label}</span>
          </button>
        `).join("")}
      </div>
    </div>
  </header>`;
}

function dashboard() {
  const metrics = healthMetrics.map(m => `
    <div class="row">
      <div class="row-left">
        <div class="icon-emoji" style="font-size:18px">${m.emoji}</div>
        <div class="meta">
          <div class="name">${escapeHtml(m.name)}</div>
          <div class="sub">${escapeHtml(m.value)}</div>
        </div>
      </div>
      ${statusBadge(m.status)}
    </div>
  `).join("");

  const macro = state.macroNutrients;

  const macroCard = (title, emoji, consumed, goal, suffix, note) => `
    <div class="kpi">
      <div class="kpi-top"><span class="icon-emoji">${emoji}</span> ${escapeHtml(title)}</div>
      <div class="kpi-value"><strong>${consumed}</strong><span>${suffix} / ${goal}${suffix}</span></div>
      <div class="progress"><div style="width:${pct(consumed, goal)}%"></div></div>
      <div class="kpi-note">${escapeHtml(note)}</div>
    </div>
  `;

  const remainingCalories = Math.max(0, state.dailyCalories - state.consumedCalories);

  const insights = recentInsights.map(i => `
    <div class="insight ${i.type}">
      <div class="i-emoji">${i.type === 'positive' ? '💚' : i.type === 'tip' ? '💡' : '⚠️'}</div>
      <div>
        <h4>${escapeHtml(i.title)}</h4>
        <p>${escapeHtml(i.description)}</p>
      </div>
    </div>
  `).join("");

  return `
  <div class="grid grid-3 fade-in">
    <div class="stack">
      <section class="card">
        <div class="card-title">
          <h2>🧬 Visão Geral de Saúde</h2>
          <span class="badge tip">Tendência</span>
        </div>
        <div class="stack" style="gap:10px">${metrics}</div>
      </section>

      <section class="card">
        <div class="card-title">
          <h2>📊 Nutrientes Diários</h2>
          <span class="badge tip">Hoje</span>
        </div>

        <div class="kpi-grid">
          <div class="kpi">
            <div class="kpi-top"><span class="icon-emoji">🔥</span> Calorias</div>
            <div class="kpi-value"><strong>${state.consumedCalories}</strong><span>/ ${state.dailyCalories}</span></div>
            <div class="progress"><div style="width:${pct(state.consumedCalories, state.dailyCalories)}%"></div></div>
            <div class="kpi-note">${remainingCalories} cal restantes</div>
          </div>

          ${macroCard("Proteína", "💧", macro.protein.consumed, macro.protein.goal, "", `${Math.max(0, macro.protein.goal - macro.protein.consumed)}g restantes`)}
          ${macroCard("Carboidratos", "🟢", macro.carbs.consumed, macro.carbs.goal, "", `${Math.max(0, macro.carbs.goal - macro.carbs.consumed)}g restantes`)}
          ${macroCard("Gorduras", "🟣", macro.fats.consumed, macro.fats.goal, "", `${Math.max(0, macro.fats.goal - macro.fats.consumed)}g restantes`)}
        </div>
      </section>

      <section class="card">
        <div class="card-title">
          <h2>💡 Insights Recentes</h2>
          <span class="badge tip">IA</span>
        </div>
        <div class="stack" style="gap:10px">${insights}</div>
      </section>
    </div>

    <aside class="stack">
      <section class="card">
        <div class="card-title">
          <h2>⚡ Ações Rápidas</h2>
          <span class="badge tip">Atalhos</span>
        </div>

        <div class="stack" style="gap:10px">
          ${quickBtn("📂 Upload de Exames", "IA analisará seus resultados", "labs")}
          ${quickBtn("📸 Foto da Refeição", "Estimativa automática de calorias", "food", true)}
          ${quickBtn("🤖 Chat com IA", "Assistente de saúde 24/7", "dashboard", false, true)}
          ${quickBtn("📋 Upload Plano Alimentar", "Importe seu plano receitado", "nutrition-plan")}
        </div>
      </section>

      <section class="card privacy">
        <div class="card-title">
          <h2>🔒 Privacidade Garantida</h2>
          <span class="badge tip">Security</span>
        </div>
        <small>Seus dados são criptografados com tecnologia de ponta.</small>
        <div class="chips">
          <span class="chip">AES-256</span>
          <span class="chip">TLS 1.3</span>
          <span class="chip">Privacy by Design</span>
        </div>
      </section>
    </aside>
  </div>
  `;
}


function quickBtn(title, subtitle, tabId, openFood = false, openChat = false) {
  return `
    <button class="quick-btn" data-action="quick" data-tab="${escapeHtml(tabId)}" data-openfood="${openFood ? '1' : '0'}" data-openchat="${openChat ? '1' : '0'}">
      <div class="quick-ico">⚡</div>
      <div class="quick-text">
        <div class="t">${escapeHtml(title)}</div>
        <div class="s">${escapeHtml(subtitle)}</div>
      </div>
      <div class="chev">›</div>
    </button>
  `;
}



function nutritionPlan() {
  const hasPlan = !!state.planUploaded;

  const pills = `
    <div class="pill-tabs" role="tablist" aria-label="Plano alimentar">
      <div class="pill ${state.planView === "cronograma" ? "active" : ""}" data-action="set-plan-view-cronograma">📅 Cronograma</div>
      <div class="pill ${state.planView === "substituicoes" ? "active" : ""}" data-action="set-plan-view-substituicoes">🔁 Substituições</div>
      <div class="pill ${state.planView === "notas" ? "active" : ""}" data-action="set-plan-view-notas">📝 Notas</div>
    </div>
  `;

  return `
    <div class="fade-in">
      <div class="card" style="max-width:920px;margin:0 auto">
        <div class="section-head">
          <div class="logo">🍽️</div>
          <h2>Plano Alimentar</h2>
          <p>Importe o plano do nutricionista e visualize o cronograma e orientações (importação simulada).</p>
        </div>

        ${!hasPlan ? `
          <div id="dzPlan" class="dropzone" aria-label="Enviar plano alimentar">
            <div class="dz-icon">📄</div>
            <div class="dz-body">
              <div class="dz-title">Arraste e solte o PDF do plano aqui</div>
              <div class="dz-sub">ou selecione um arquivo (PDF).</div>
            </div>
            <div class="dz-cta">
              <input id="planFile" type="file" accept=".pdf" class="hidden" />
              <button class="btn" data-action="trigger-plan">Selecionar PDF</button>
            </div>
          </div>

          <div class="notice warn" style="margin-top:12px">
            <div>📌</div>
            <div>
              <h4>Como funciona</h4>
              <p>Após importar, o app monta um cronograma exemplo e você poderá navegar pelas abas.</p>
            </div>
          </div>
        ` : `
          <div class="section-actions">
            <span class="file-chip"><span class="dot"></span> ${escapeHtml(state.planFileName || "Plano importado")}</span>
            <button class="tab-btn" data-action="reset-plan">Enviar outro arquivo</button>
          </div>

          ${pills}

          <div style="margin-top:14px">
            ${state.planView === "cronograma" ? planCronograma() : ""}
            ${state.planView === "substituicoes" ? planSubstituicoes() : ""}
            ${state.planView === "notas" ? planNotas() : ""}
          </div>
        `}
      </div>
    </div>
  `;
}

function planCronograma() {
  const items = (state.recipeSuggestions || []);

  const rows = items.map((r, idx) => `
    <div class="row">
      <div class="row-left">
        <div class="icon-emoji">${idx === 0 ? "☀️" : idx === 1 ? "🍛" : idx === 2 ? "🥤" : idx === 3 ? "🌙" : "🌡️"}</div>
        <div class="meta">
          <div class="name">${escapeHtml(r.time)} — ${escapeHtml(r.name)}</div>
          <div class="sub">${escapeHtml(String(r.calories))} kcal • ${escapeHtml(r.items.slice(0, 2).join(" • "))}${r.items.length > 2 ? " • ..." : ""}</div>
        </div>
      </div>
      <span class="badge info">Refeição</span>
    </div>
  `).join("");

  return `
    <div class="soft-card">
      <div class="card-title">
        <h2>📅 Cronograma diário (exemplo)</h2>
        <span class="badge tip">Editável depois</span>
      </div>

      <div class="notice warn" style="margin-top:10px">
        <div>✅</div>
        <div>
          <h4>Como usar</h4>
          <p>Siga a sequência do dia. Quando integrarmos banco, você poderá marcar cada refeição como “concluída”.</p>
        </div>
      </div>

      <div class="stack" style="gap:10px;margin-top:10px">${rows}</div>
    </div>
  `;
}

function planSubstituicoes() {
  return `
    <div class="soft-card">
      <div class="card-title">
        <h2>🔁 Substituições inteligentes</h2>
        <span class="badge tip">Sugestões</span>
      </div>

      <div class="mini-grid" style="margin-top:10px">
        <div class="soft-card">
          <div style="font-weight:900;margin-bottom:6px">Carboidrato</div>
          <div class="muted">Mandioca ↔ Batata doce ↔ Arroz integral</div>
        </div>
        <div class="soft-card">
          <div style="font-weight:900;margin-bottom:6px">Proteína</div>
          <div class="muted">Frango ↔ Atum ↔ Ovos ↔ Carne magra</div>
        </div>
        <div class="soft-card">
          <div style="font-weight:900;margin-bottom:6px">Lanche</div>
          <div class="muted">Whey ↔ Iogurte grego ↔ Queijo cottage</div>
        </div>
      </div>

      <div class="notice danger" style="margin-top:12px">
        <div>⚠️</div>
        <div>
          <h4>Regra simples</h4>
          <p>Mantenha a porção e o objetivo (kcal/macros). Substituições devem respeitar sua orientação nutricional.</p>
        </div>
      </div>
    </div>
  `;
}

function planNotas() {
  return `
    <div class="soft-card">
      <div class="card-title">
        <h2>📝 Notas de execução</h2>
        <span class="badge tip">Rotina</span>
      </div>

      <div class="stack" style="gap:10px;margin-top:10px">
        <div class="soft-card">
          <div style="font-weight:900">Hidratação</div>
          <div class="muted">Meta diária: 35 ml/kg (ajuste conforme seu nutricionista).</div>
        </div>
        <div class="soft-card">
          <div style="font-weight:900">Horários</div>
          <div class="muted">Consistência > perfeição. Padronize horários para facilitar adesão.</div>
        </div>
        <div class="soft-card">
          <div style="font-weight:900">Ajustes</div>
          <div class="muted">Se houver treino, ajuste carboidratos antes/depois conforme orientação profissional.</div>
        </div>
      </div>
    </div>
  `;
}


function recipeList() {
  if (!state.recipeSuggestions.length) return "";
  const items = state.recipeSuggestions.map(r => `
    <div class="row" style="align-items:flex-start">
      <div class="row-left" style="align-items:flex-start">
        <div class="icon-emoji">🍽️</div>
        <div class="meta">
          <div class="name">${escapeHtml(r.name)}</div>
          <div class="sub">${r.calories} cal • ${escapeHtml(r.time)}</div>
          <div class="sub" style="margin-top:6px;color:#334155">
            ${escapeHtml(r.ingredients.join(" • "))}
          </div>
        </div>
      </div>
      <span class="badge tip">Sugestão</span>
    </div>
  `).join("");
  return `
    <div style="margin-top:16px" class="card" >
      <div class="card-title">
        <h2>🍲 Sugestões de Refeições</h2>
        <span class="badge tip">Auto</span>
      </div>
      <div class="stack" style="gap:10px">${items}</div>
    </div>
  `;
}


function labs() {
  const uploading = !!state.uploadedFile && !state.analysisResult;
  const hasFile = !!state.uploadedFile;

  const pills = `
    <div class="pill-tabs" role="tablist" aria-label="Exames">
      <div class="pill ${state.labsView === "resumo" ? "active" : ""}" data-action="set-labs-view-resumo">🧬 Resumo</div>
      <div class="pill ${state.labsView === "historico" ? "active" : ""}" data-action="set-labs-view-historico">🗂️ Histórico</div>
    </div>
  `;

  return `
    <div class="fade-in">
      <div class="card" style="max-width:920px;margin:0 auto">
        <div class="section-head">
          <div class="logo">🧪</div>
          <h2>Exames</h2>
          <p>Importe seu PDF e visualize indicadores, alertas e evolução (importação simulada).</p>
        </div>

        <div id="dzLabs" class="dropzone" aria-label="Enviar exames">
          <div class="dz-icon">🧪</div>
          <div class="dz-body">
            <div class="dz-title">Arraste e solte seu PDF de exames</div>
            <div class="dz-sub">ou selecione um arquivo. Após importar, você verá resumo e histórico.</div>
          </div>
          <div class="dz-cta">
            <input id="labFile" type="file" accept=".pdf" class="hidden" />
            <button class="btn" data-action="trigger-lab">Selecionar PDF</button>
            ${hasFile ? `<button class="tab-btn" data-action="reset-lab">Trocar arquivo</button>` : ``}
          </div>
        </div>

        <div class="section-actions" style="margin-top:12px">
          ${hasFile ? `<span class="file-chip"><span class="dot"></span> ${escapeHtml(state.uploadedFile)}</span>` : `<span class="muted">Nenhum arquivo importado ainda.</span>`}
          ${hasFile ? `<button class="tab-btn" data-action="reanalyze-lab">Reanalisar</button>` : ``}
        </div>

        ${uploading ? `
          <div class="notice warn" style="margin-top:12px">
            <div>⏳</div>
            <div>
              <h4>Analisando…</h4>
              <p>Estamos extraindo marcadores e classificando alertas.</p>
            </div>
          </div>
        ` : ``}

        ${pills}

        <div class="list-tools">
          <div class="search">
            <span aria-hidden="true">🔎</span>
            <input id="labsSearch" type="text" placeholder="Buscar marcador (ex.: Vitamina D, Ferro, Colesterol)" />
          </div>
          <div class="muted">${(state.labsHistory || []).length} importações</div>
        </div>

        <div style="margin-top:12px">
          ${state.labsView === "resumo" ? labsResumo() : ""}
          ${state.labsView === "historico" ? labsHistorico() : ""}
        </div>
      </div>
    </div>
  `;
}

function labsResumo() {
  const data = state.analysisResult || {};
  const q = (state.labsSearch || "").toLowerCase().trim();

  const items = [
    { key: "vitaminD", label: "Vitamina D", icon: "💊", unit: "ng/mL" },
    { key: "iron", label: "Ferro", icon: "🩸", unit: "µg/dL" },
    { key: "cholesterol", label: "Colesterol", icon: "⚠️", unit: "mg/dL" },
  ].filter(it => !q || it.label.toLowerCase().includes(q));

  if (!state.analysisResult) {
    return `
      <div class="notice warn">
        <div>📌</div>
        <div>
          <h4>Importe um PDF para ver o resumo</h4>
          <p>Depois do upload, exibiremos os principais marcadores com alertas.</p>
        </div>
      </div>
    `;
  }

  const rows = items.map(it => {
    const v = data[it.key];
    if (!v) return "";
    const badge = v.status === "normal" ? `<span class="badge ok">Normal</span>` : v.status === "low" ? `<span class="badge warn2">Baixo</span>` : `<span class="badge danger">Alto</span>`;
    return `
      <div class="row">
        <div class="row-left">
          <div class="icon-emoji">${it.icon}</div>
          <div class="meta">
            <div class="name">${escapeHtml(it.label)}</div>
            <div class="sub">${escapeHtml(String(v.value))} ${escapeHtml(it.unit)} • Ref: ${escapeHtml(v.normal)}</div>
          </div>
        </div>
        ${badge}
      </div>
    `;
  }).join("");

  return `
    <div class="soft-card">
      <div class="card-title">
        <h2>🧬 Visão geral de saúde</h2>
        <span class="badge tip">Resumo</span>
      </div>
      <div class="stack" style="gap:10px;margin-top:10px">${rows || `<div class="muted">Nenhum marcador encontrado para sua busca.</div>`}</div>
    </div>
  `;
}

function labsHistorico() {
  const hist = (state.labsHistory || []);
  if (!hist.length) {
    return `
      <div class="notice warn">
        <div>🗂️</div>
        <div>
          <h4>Sem histórico ainda</h4>
          <p>Faça uma importação para salvar um snapshot (simulado) e acompanhar evolução.</p>
        </div>
      </div>
    `;
  }

  const q = (state.labsSearch || "").toLowerCase().trim();

  const rows = hist.map(h => {
    const line = `Vit D: ${h.vitaminD} • Ferro: ${h.iron} • Col: ${h.cholesterol}`;
    if (q && !("vitamina d ferro colesterol".includes(q) || line.toLowerCase().includes(q))) return "";
    return `
      <div class="row">
        <div class="row-left">
          <div class="icon-emoji">📅</div>
          <div class="meta">
            <div class="name">${escapeHtml(h.date)}</div>
            <div class="sub">${escapeHtml(line)}</div>
          </div>
        </div>
        <span class="badge tip">Snapshot</span>
      </div>
    `;
  }).join("");

  return `
    <div class="soft-card">
      <div class="card-title">
        <h2>🗂️ Histórico de importações</h2>
        <span class="badge tip">Últimas 10</span>
      </div>
      <div class="stack" style="gap:10px;margin-top:10px">${rows || `<div class="muted">Nenhum item encontrado para sua busca.</div>`}</div>
    </div>
  `;
}


function analysisBlock() {
  const entries = Object.entries(state.analysisResult);
  const rows = entries.map(([k, v]) => {
    const label = k.replace(/([A-Z])/g, " $1").trim();
    const bad = (v.status === "low" || v.status === "high");
    const badge = bad ? `<span class="badge bad">${v.status === "low" ? "⚠️ Baixo" : "⚠️ Alto"}</span>` : `<span class="badge ok">✅ Normal</span>`;
    return `
      <div class="row">
        <div class="meta">
          <div class="name">${escapeHtml(label)}</div>
          <div class="sub">Valor: ${v.value} • Normal: ${escapeHtml(v.normal)}</div>
        </div>
        ${badge}
      </div>
    `;
  }).join("");
  return `
    <div class="card">
      <div class="card-title">
        <h2>📊 Resultados da Análise</h2>
        <span class="badge tip">IA</span>
      </div>
      <div class="stack" style="gap:10px">${rows}</div>
      <button class="tab-btn" style="margin-top:12px" data-action="reset-lab">Enviar outro arquivo</button>
    </div>
  `;
}



function measures() {
  const hasFile = !!state.measurementsFile;

  const pills = `
    <div class="pill-tabs" role="tablist" aria-label="Medidas">
      <div class="pill ${state.measuresView === "resumo" ? "active" : ""}" data-action="set-measures-view-resumo">📊 Resumo</div>
      <div class="pill ${state.measuresView === "historico" ? "active" : ""}" data-action="set-measures-view-historico">📈 Evolução</div>
    </div>
  `;

  return `
    <div class="fade-in">
      <div class="card" style="max-width:920px;margin:0 auto">
        <div class="section-head">
          <div class="logo">📏</div>
          <h2>Medidas (Antropometria)</h2>
          <p>Importe suas medidas para ver resumo e evolução (importação simulada).</p>
        </div>

        <div id="dzMeasures" class="dropzone" aria-label="Enviar medidas">
          <div class="dz-icon">📏</div>
          <div class="dz-body">
            <div class="dz-title">Arraste e solte o PDF de antropometria</div>
            <div class="dz-sub">ou selecione um arquivo. O sistema monta o resumo automaticamente.</div>
          </div>
          <div class="dz-cta">
            <input id="measuresFile" type="file" accept=".pdf" class="hidden" />
            <button class="btn" data-action="trigger-measures">Selecionar PDF</button>
            ${hasFile ? `<button class="tab-btn" data-action="reset-measures">Trocar arquivo</button>` : ``}
          </div>
        </div>

        <div class="section-actions" style="margin-top:12px">
          ${hasFile ? `<span class="file-chip"><span class="dot"></span> ${escapeHtml(state.measurementsFile)}</span>` : `<span class="muted">Nenhum arquivo importado ainda.</span>`}
        </div>

        ${pills}

        <div style="margin-top:12px">
          ${!hasFile ? `
            <div class="notice warn">
              <div>📌</div>
              <div>
                <h4>Importe um PDF para ver suas medidas</h4>
                <p>Após o upload, exibiremos KPIs, circunferências e dobras cutâneas.</p>
              </div>
            </div>
          ` : `
            ${state.measuresView === "resumo" ? measuresSummary() : measuresHistory()}
          `}
        </div>

        <div style="margin-top:14px" class="notice danger">
          <div>⚠️</div>
          <div>
            <h4>Aviso importante</h4>
            <p>Os valores servem para acompanhamento e não substituem avaliação profissional.</p>
          </div>
        </div>
      </div>
    </div>
  `;
}


function measuresSummary() {
  const s = state.measurementsSummary;

  const top = `
    <div class="kpi-grid">
      ${summaryKpi("Altura", `${s.height}`, "cm")}
      ${summaryKpi("Peso", `${s.weight}`, "kg")}
      ${summaryKpi("IMC", `${s.bmi}`, s.bmiClass || "")}
      ${summaryKpi("% Gordura", `${s.bodyFat}`, s.bodyFatClass || "")}
    </div>
  `;

  const circRows = (s.circumferences || []).slice(0, 10).map(c => `
    <div class="row">
      <div class="meta">
        <div class="name">${escapeHtml(c.label)}</div>
        <div class="sub">${escapeHtml(c.value)}</div>
      </div>
      <span class="badge tip">Circunferência</span>
    </div>
  `).join("");

  const foldRows = (s.skinfolds || []).slice(0, 7).map(d => `
    <div class="row">
      <div class="meta">
        <div class="name">${escapeHtml(d.label)}</div>
        <div class="sub">${escapeHtml(d.value)}</div>
      </div>
      <span class="badge tip">Dobra</span>
    </div>
  `).join("");

  return `
    <div class="card">
      <div class="card-title">
        <h2>📊 Resumo das Medidas</h2>
        <span class="badge tip">Importado</span>
      </div>
      ${top}

      <div class="stack" style="gap:12px;margin-top:12px">
        <div class="notice warn">
          <div>📌</div>
          <div>
            <h4>Principais circunferências</h4>
            <p>Listagem parcial (simulação). Você pode expandir isso depois para todas as medidas.</p>
          </div>
        </div>
        <div class="stack" style="gap:10px">${circRows}</div>

        <div class="notice warn">
          <div>🧷</div>
          <div>
            <h4>Dobras cutâneas</h4>
            <p>Listagem parcial (simulação).</p>
          </div>
        </div>
        <div class="stack" style="gap:10px">${foldRows}</div>
      </div>
    </div>
  `;
}

function measuresHistory() {
  const rows = state.measurementsHistory.map(h => `
    <div class="row">
      <div class="row-left">
        <div class="icon-emoji" style="font-size:18px">📅</div>
        <div class="meta">
          <div class="name">${escapeHtml(h.date)}</div>
          <div class="sub">Peso: ${escapeHtml(h.weight)} • % Gordura: ${escapeHtml(h.bodyFat)} • Cintura: ${escapeHtml(h.waist)}</div>
        </div>
      </div>
      <span class="badge tip">Evolução</span>
    </div>
  `).join("");

  return `
    <div class="card">
      <div class="card-title">
        <h2>📈 Evolução</h2>
        <span class="badge tip">Histórico</span>
      </div>
      <div class="stack" style="gap:10px">${rows}</div>
    </div>
  `;
}

function food() {
  const total = totalTodayCalories();
  return `
    <div class="fade-in">
      <div class="card" style="max-width:820px;margin:0 auto">
        <div class="section-head">
          <div class="logo">🥗</div>
          <h2>🥗 Registro de Alimentação Inteligente</h2>
          <p>Registre suas refeições em segundos com IA (simulada).</p>
        </div>

        ${!state.showMealTypeSelector ? mealTypeSelector() : mealRegisterMethods()}

        <div class="log">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px">
            <h3>🍽️ Registro de Hoje</h3>
            <div class="total">Total: ${total} cal</div>
          </div>

          <div class="stack" style="gap:10px">
            ${state.mealLog.map(m => `
              <div class="log-item">
                <div class="left">
                  <div class="emoji">${m.emoji}</div>
                  <div>
                    <div class="type">${escapeHtml(m.type)}</div>
                    <div class="time">${escapeHtml(m.time)}</div>
                  </div>
                </div>
                <div class="right">
                  <span>${m.calories} cal</span>
                  ${m.calories > 0 ? `<span class="dot-ok" title="Registrado"></span>` : ``}
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    </div>
  `;
}

function mealTypeSelector() {
  const card = (type, emoji, desc) => `
    <button class="meal-card" data-action="select-meal" data-meal="${escapeHtml(type)}">
      <div class="emoji">${emoji}</div>
      <div>
        <div class="title">${emoji} ${escapeHtml(type)}</div>
        <div class="desc">${escapeHtml(desc)}</div>
      </div>
    </button>
  `;
  return `
    <div class="meal-grid" style="margin-bottom:16px">
      ${card("Café da manhã", "☕", "Registrar sua primeira refeição")}
      ${card("Almoço", "🍱", "Registrar sua refeição principal")}
      ${card("Jantar", "🌙", "Registrar sua última refeição")}
      ${card("Lanche", "🍎", "Registrar seu lanche")}
    </div>
  `;
}

function mealRegisterMethods() {
  return `
    <div class="stack" style="gap:12px;margin-bottom:16px">
      <div style="display:flex;align-items:center;gap:10px">
        <button class="icon-btn" data-action="back-meals" aria-label="Voltar">←</button>
        <div style="font-weight:900;font-size:18px">Registrar ${escapeHtml(state.selectedMealType)}</div>
      </div>

      <div class="methods">
        <button class="method" data-action="method-photo">
          <div style="font-size:22px">📸</div>
          <strong>Foto</strong>
          <span>IA analisa seu prato</span>
        </button>

        <button class="method" data-action="method-voice">
          <div style="font-size:22px">🎤</div>
          <strong>Voz</strong>
          <span>"Comi frango com arroz"</span>
        </button>

        <button class="method" data-action="method-barcode">
          <div style="font-size:22px">🔍</div>
          <strong>Código</strong>
          <span>Scanner de produtos</span>
        </button>
      </div>
    </div>
  `;
}

function progress() {
  const subtabs = `
    <div class="subtabs">
      <button class="subtab ${state.showProgressSubmenu === "exams" ? "active" : ""}" data-action="progress-sub" data-sub="exams">Histórico de Exames</button>
      <button class="subtab ${state.showProgressSubmenu === "biomarkers" ? "active" : ""}" data-action="progress-sub" data-sub="biomarkers">Tendências de Biomarcadores</button>
    </div>
  `;

  return `
    <div class="fade-in">
      <div class="card" style="max-width:820px;margin:0 auto">
        <div class="section-head">
          <div class="logo">📈</div>
          <h2>📈 Rastreamento de Progresso</h2>
          <p>Acompanhe sua jornada de saúde ao longo do tempo.</p>
        </div>

        ${subtabs}

        ${state.showProgressSubmenu === "exams" ? progressExams() : progressBiomarkers()}
      </div>
    </div>
  `;
}

function progressExams() {
  const statusPill = (s) => {
    const k = s.toLowerCase();
    if (k.includes("atenção")) return `<span class="badge warn">${escapeHtml(s)}</span>`;
    if (k.includes("ótimo")) return `<span class="badge ok">${escapeHtml(s)}</span>`;
    return `<span class="badge bad">${escapeHtml(s)}</span>`;
  };

  const cards = examHistory.map(e => `
    <div class="card" style="box-shadow:none">
      <div class="card-title">
        <div>
          <div style="font-weight:900">Exame de Sangue</div>
          <div style="display:flex;gap:10px;align-items:center;margin-top:6px">
            <div style="color:var(--muted);font-weight:700;font-size:12px">📅 ${escapeHtml(e.date)}</div>
            ${statusPill(e.status)}
          </div>
        </div>
        <button class="tab-btn" style="font-size:12px;padding:10px 12px" data-action="noop">Ver Detalhes</button>
      </div>

      <div style="display:flex;gap:18px;flex-wrap:wrap">
        ${miniStat("Ótimo", e.optimal, "#22c55e")}
        ${miniStat("Atenção", e.attention, "#eab308")}
        ${miniStat("Melhorar", e.improve, "#ef4444")}
      </div>
    </div>
  `).join("");

  return `
    <div class="stack" style="gap:12px">
      <div class="notice warn">
        <div>🗃️</div>
        <div>
          <h4>Histórico de Exames de Sangue</h4>
          <p>Todos os seus exames importados e analisados (dados do protótipo).</p>
        </div>
      </div>

      ${cards}

      <div class="kpi-grid">
        ${summaryKpi("Total de Exames", "3", "Último: 14/01/2024")}
        ${summaryKpi("Biomarcadores Analisados", "4", "Por exame")}
        ${summaryKpi("Melhora Geral", "+12%", "Últimos 6 meses")}
      </div>
    </div>
  `;
}

function miniStat(label, value, color) {
  return `
    <div style="display:flex;align-items:center;gap:10px">
      <div style="width:22px;height:22px;border-radius:999px;background:${color};display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:12px">✓</div>
      <div>
        <div style="color:var(--muted);font-size:11px;font-weight:700">${escapeHtml(label)}</div>
        <div style="font-weight:900">${value}</div>
      </div>
    </div>
  `;
}

function summaryKpi(label, value, note) {
  return `
    <div class="kpi">
      <div style="color:var(--muted);font-size:12px;font-weight:700;margin-bottom:8px">${escapeHtml(label)}</div>
      <div style="font-size:22px;font-weight:900">${escapeHtml(value)}</div>
      <div class="kpi-note">${escapeHtml(note)}</div>
    </div>
  `;
}

function progressBiomarkers() {
  const btns = biomarkerTrends.map(b => `
    <button class="tab-btn ${b.name === "Colesterol Total" ? "active" : ""}" data-action="noop">${escapeHtml(b.name)}</button>
  `).join("");

  const values = biomarkerTrends[0].values.map(v => `
    <div style="min-width:88px;text-align:center">
      <div style="height:44px;border-radius:12px;background:linear-gradient(90deg,#22c55e,#14b8a6);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900">
        ${v.value}
      </div>
      <div style="margin-top:8px;color:var(--muted);font-weight:700;font-size:11px">${escapeHtml(v.date)}</div>
    </div>
  `).join("");

  return `
    <div class="stack" style="gap:12px">
      <div class="notice warn">
        <div>📌</div>
        <div>
          <h4>Selecione o Biomarcador</h4>
          <p>Visualize a evolução dos seus resultados ao longo do tempo (exemplo estático).</p>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:10px">${btns}</div>

      <div class="card" style="box-shadow:none">
        <div class="card-title">
          <div>
            <div style="font-weight:900;font-size:18px">Colesterol Total</div>
            <div style="color:var(--muted);font-weight:700;font-size:12px;margin-top:4px">Ref: &lt; 200 mg/dL</div>
          </div>
          <span class="badge ok">Melhorando</span>
        </div>

        <div class="kpi" style="margin-bottom:12px">
          <div style="display:flex;align-items:center;justify-content:space-between">
            <div>
              <div style="color:var(--muted);font-weight:700;font-size:12px">Valor Atual</div>
              <div style="font-weight:900;font-size:24px">210 mg/dL</div>
            </div>
            <span class="badge ok">Melhorando</span>
          </div>
        </div>

        <div style="display:flex;gap:12px;overflow:auto;padding-bottom:6px">${values}</div>

        <div class="notice warn" style="margin-top:12px">
          <div>🧾</div>
          <div>
            <h4>Interpretação</h4>
            <p>Seu colesterol total tem diminuído gradualmente nos últimos meses, o que é positivo. Continue com a dieta e exercícios recomendados.</p>
          </div>
        </div>
      </div>

      <div class="notice warn">
        <div>⏱️</div>
        <div>
          <h4>Período de Análise</h4>
          <p>Botões ilustrativos (não alteram o gráfico nesta versão).</p>
          <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:10px">
            ${["7 Dias", "30 Dias", "90 Dias", "1 Ano"].map(p => `<button class="tab-btn ${p === "30 Dias" ? "active" : ""}" data-action="noop">${p}</button>`).join("")}
          </div>
        </div>
      </div>
    </div>
  `;
}

function footerNav() {
  return `
    <div class="footer-nav">
      ${tabs.map(t => `
        <button class="ft-btn ${state.activeTab === t.id ? 'active' : ''}" data-action="tab" data-tab="${t.id}">
          <div style="font-size:18px">${t.emoji}</div>
          <div>${t.label}</div>
        </button>
      `).join("")}
    </div>
  `;
}

function fab() {
  if (!state.showChatbot) {
    return `
      <div class="fab">
        <button class="fab-btn" data-action="open-chat" aria-label="Abrir chat">🤖</button>
      </div>
    `;
  }

  return `
    <div class="fab">
      <div class="chat fade-in" role="dialog" aria-label="Chat Nutrixo">
        <div class="chat-head">
          <div class="chat-head-top">
            <div class="chat-title">
              <div class="chat-pill">🤖</div>
              <div>Assistente Nutrixo</div>
            </div>
            <button class="icon-btn" data-action="close-chat" aria-label="Fechar chat" style="border-color:rgba(255,255,255,.25);background:rgba(255,255,255,.14);color:#fff">✕</button>
          </div>
          <div class="chat-sub">Sempre disponível para ajudar</div>
        </div>

        <div class="chat-body" id="chatBody">
          ${state.chatMessages.map(m => `<div class="bubble ${m.type}">${escapeHtml(m.message)}</div>`).join("")}
        </div>

        <form class="chat-form" data-action="chat-submit">
          <input type="text" name="msg" autocomplete="off" placeholder="Digite sua pergunta..." />
          <button type="submit" aria-label="Enviar">➤</button>
        </form>
      </div>
    </div>
  `;
}

function content() {
  switch (state.activeTab) {
    case "dashboard": return dashboard();
    case "nutrition-plan": return nutritionPlan();
    case "labs": return labs();
    case "measures": return measures();
    case "food": return food();
    case "progress": return progress();
    default: return dashboard();
  }
}

function generateRecipeSuggestions() {
  state.recipeSuggestions = [
    { id: 1, name: "Café da Manhã com Mandioca e Ovos", calories: 420, ingredients: ["Mandioca cozida (150g)", "Ovo de galinha (4 unidades)", "Requeijão Cremoso Light (30g)"], time: "Manhã" },
    { id: 2, name: "Almoço Balanceado com Frango", calories: 680, ingredients: ["Peito de frango sem pele grelhado (140g)", "Arroz branco ou integral (90g)", "Feijão cozido (140g)", "Salada crua à vontade"], time: "Almoço" },
    { id: 3, name: "Lanche Proteico com Banana e Whey", calories: 320, ingredients: ["Banana prata (2 unidades)", "Whey protein concentrado (30g)", "Aveia em flocos (15g)"], time: "Tarde" },
    { id: 4, name: "Jantar com Mandioca e Frango", calories: 450, ingredients: ["Mandioca cozida (150g)", "Peito de frango sem pele (150g)"], time: "Jantar" },
    { id: 5, name: "Ceia Sanduíche Integral", calories: 380, ingredients: ["Pão de forma integral (2 fatias)", "Peito de frango desfiado (100g)", "Requeijão Cremoso Light (40g)", "Salada à vontade"], time: "Noite" }
  ];
}

function simulateLabAnalysis() {
  // Simula análise em 2s como no protótipo
  state.analysisResult = null;
  render();
  setTimeout(() => {
    state.analysisResult = {
      vitaminD: { value: 28, normal: "30-100", status: "low" },
      iron: { value: 120, normal: "60-170", status: "normal" },
      cholesterol: { value: 220, normal: "100-200", status: "high" }
    };

    // salva no histórico (simulação)
    if (state.uploadedFile) {
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, "0");
      const mm = String(now.getMonth() + 1).padStart(2, "0");
      const yyyy = now.getFullYear();
      const date = `${dd}/${mm}/${yyyy}`;
      const snapshot = {
        date,
        file: state.uploadedFile,
        vitaminD: state.analysisResult.vitaminD.value,
        iron: state.analysisResult.iron.value,
        cholesterol: state.analysisResult.cholesterol.value
      };
      state.labsHistory = [snapshot, ...(state.labsHistory || [])].slice(0, 10);
    }

    render();
  }, 2000);
}

function addMeal(extra = {}) {
  const estimatedCalories = Math.floor(Math.random() * 300) + 200;
  state.consumedCalories += estimatedCalories;

  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const type = state.selectedMealType || "Refeição";

  state.mealLog.push({
    id: uid(),
    type,
    calories: estimatedCalories,
    time,
    emoji: mealEmoji(type),
    ...extra
  });

  state.showMealTypeSelector = false;
  state.selectedMealType = "";
}


function handleAction(el, action) {
  switch (action) {
    case "toggle-notifications":
      if (state.notificationsOpen || state.notificationsSheetOpen) {
        closeNotifications();
      } else {
        openNotifications();
      }
      break;

    case "close-notifications":
      closeNotifications();
      break;

    case "open-notif": {
      const tab = el.getAttribute("data-tab");
      const id = el.getAttribute("data-id");
      if (tab && id) onNotificationClick(tab, id);

      // Fecha menus/sheets abertos para manter UX consistente
      setState({
        profileOpen: false,
        profileSheetOpen: false,
        profileNotifOpen: false,
        notificationsOpen: false,
        notificationsSheetOpen: false
      });
      break;
    }

    case "toggle-menu":
      setState({ isMenuOpen: !state.isMenuOpen });
      break;

    case "tab": {
      const tab = el.getAttribute("data-tab");
      setState({ activeTab: tab, isMenuOpen: false });
      break;
    }

    case "quick": {
      const tab = el.getAttribute("data-tab");
      const openFood = el.getAttribute("data-openfood") === "1";
      const openChat = el.getAttribute("data-openchat") === "1";
      setState({ activeTab: tab, isMenuOpen: false, showMealTypeSelector: openFood, showChatbot: openChat });
      break;
    }

    case "trigger-lab":
      document.getElementById("labFile")?.click();
      break;

    case "reset-lab":
      setState({ uploadedFile: null, analysisResult: null, labsView: "resumo" });
      break;

    case "reanalyze-lab":
      if (state.uploadedFile) simulateLabAnalysis();
      break;

    case "trigger-plan":
      document.getElementById("planFile")?.click();
      break;

    case "reset-plan":
      setState({ planUploaded: false, planView: "cronograma", recipeSuggestions: [], planFileName: null });
      break;

    case "trigger-measures":
      document.getElementById("measuresFile")?.click();
      break;

    case "reset-measures":
      setState({ measurementsFile: null, measurementsUploaded: false, measurementsSummary: null, measurementsHistory: [], measuresView: "resumo" });
      break;

    case "set-labs-view-resumo":
      setState({ labsView: "resumo" });
      break;
    case "set-labs-view-historico":
      setState({ labsView: "historico" });
      break;

    case "set-measures-view-resumo":
      setState({ measuresView: "resumo" });
      break;
    case "set-measures-view-historico":
      setState({ measuresView: "historico" });
      break;

    case "set-plan-view-cronograma":
      setState({ planView: "cronograma" });
      break;
    case "set-plan-view-substituicoes":
      setState({ planView: "substituicoes" });
      break;
    case "set-plan-view-notas":
      setState({ planView: "notas" });
      break;

    case "select-meal": {
      const meal = el.getAttribute("data-meal");
      setState({ selectedMealType: meal, showMealTypeSelector: true });
      break;
    }

    case "back-meals":
      setState({ showMealTypeSelector: false, selectedMealType: "" });
      break;

    case "method-photo":
      addMeal();
      render();
      break;

    case "method-voice":
      addMeal({ source: "voice" });
      render();
      break;

    case "method-barcode":
      addMeal({ source: "barcode" });
      render();
      break;

    case "progress-sub": {
      const sub = el.getAttribute("data-sub");
      setState({ showProgressSubmenu: sub });
      break;
    }

    case "open-chat":
      setState({ showChatbot: true });
      break;

    case "close-chat":
      setState({ showChatbot: false });
      break;
    case "login-email": {
      // Atualiza estado sem re-render (evita perder foco/caret).
      const v = el.value ?? "";
      state.loginEmail = v;
      state.authError = "";
      state.loginForgotSent = false;
      state.loginTouched = { ...state.loginTouched, email: true };
      updateLoginUI(document.getElementById("app"));
      break;
    }
    case "login-password": {
      const v = el.value ?? "";
      state.loginPassword = v;
      state.authError = "";
      state.loginForgotSent = false;
      state.loginTouched = { ...state.loginTouched, password: true };
      updateLoginUI(document.getElementById("app"));
      break;
    }

    case "toggle-profile":
      if (state.profileOpen || state.profileSheetOpen) {
        closeProfile();
      } else {
        openProfile();
      }
      break;


    case "toggle-profile-notifs":
      setState({ profileNotifOpen: !state.profileNotifOpen });
      break;

    case "close-profile":
      closeProfile();
      break;

    case "logout":
      logout();
      break;

    case "view-profile":
      setState({ authError: "Tela de perfil completa será habilitada em breve.", profileOpen: false, profileSheetOpen: false });
      break;

    case "toggle-password":
      // Re-render necessário para trocar type password/text. Reposiciona foco no campo de senha.
      setState({ loginShowPassword: !state.loginShowPassword, loginRefocusPassword: true });
      break;

    case "forgot-password": {
      // Prototype: just show a friendly confirmation
      if (!isValidEmail(state.loginEmail)) {
        setState({ authError: "Informe um e-mail válido para recuperar a senha.", loginTouched: { ...state.loginTouched, email: true } });
      } else {
        setState({ authError: "", loginForgotSent: true });
      }
      break;
    }

    case "create-account":
      setState({ authError: "Cadastro ainda não disponível nesta versão.", loginForgotSent: false });
      break;

    case "submit-login": {
      const emailOk = isValidEmail(state.loginEmail);
      const passOk = isValidPassword(state.loginPassword);
      if (!emailOk || !passOk) {
        setState({
          authError: "Revise os campos para continuar.",
          loginTouched: { email: true, password: true },
          loginForgotSent: false
        });
        break;
      }

      // Mock auth (prepared for real integration)
      setState({ authLoading: true, authError: "", loginForgotSent: false });
      window.setTimeout(() => {
        const ok = (String(state.loginEmail).toLowerCase().trim() === "demo@nutrixo.com" && String(state.loginPassword) === "nutrixo123")
          || (String(state.loginPassword) === "nutrixo123");
        if (!ok) {
          setState({ authLoading: false, authError: "Credenciais inválidas. Verifique e tente novamente." });
          return;
        }
        setState({ authLoading: false, isAuthenticated: true, activeTab: "dashboard" });
      }, 650);
      break;
    }

    case "noop":
    default:
      // noop
      break;
  }
}


/* ---------------- Render & Events ---------------- */


function wireGlobalNotificationsHandlers(root) {
  // Close on ESC (desktop and mobile)
  document.onkeydown = (e) => {
    if (e.key === "Escape") {
      if (state.notificationsOpen || state.notificationsSheetOpen) closeNotifications();
      if (state.isMenuOpen) setState({ isMenuOpen: false });
    }
  };

  // Click outside (desktop popover only)
  const bell = root.querySelector(".bell-btn");
  const pop = root.querySelector(".notifications-popover");
  if (state.notificationsOpen && pop && bell) {
    const handler = (ev) => {
      const t = ev.target;
      if (!pop.contains(t) && !bell.contains(t)) {
        closeNotifications();
        document.removeEventListener("mousedown", handler, true);
        document.removeEventListener("touchstart", handler, true);
      }
    };
    document.addEventListener("mousedown", handler, true);
    document.addEventListener("touchstart", handler, true);
  }

  // Focus initial for desktop popover
  if (state.notificationsOpen && pop) {
    const body = pop.querySelector(".np-body");
    body && body.focus && body.focus();
  }
}



function focusLoginOnRender(root) {
  // Evita roubar o foco durante digitação (render é acionado a cada input).
  if (state.isAuthenticated) return;

  // Só faz autofocus 1 vez, e somente se o foco ainda estiver no BODY (ou sem foco útil).
  const active = document.activeElement;
  const isSafeToFocus = !active || active === document.body;

  if (state.loginRefocusPassword) {
    const pw = root.querySelector("#loginPassword");
    if (pw) {
      pw.focus();
      state.loginRefocusPassword = false;
      return;
    }
    state.loginRefocusPassword = false;
  }

  if (!state.loginAutoFocused && isSafeToFocus) {
    const email = root.querySelector("#loginEmail");
    if (email) {
      email.focus();
      // marca localmente sem disparar re-render
      state.loginAutoFocused = true;
    }
  }
}


function wireGlobalProfileHandlers(root) {
  const btn = root.querySelector(".avatar-btn");
  const pop = root.querySelector(".profile-popover");

  if (state.profileOpen && pop && btn) {
    const handler = (ev) => {
      const t = ev.target;
      if (!pop.contains(t) && !btn.contains(t)) {
        closeProfile();
        document.removeEventListener("mousedown", handler, true);
        document.removeEventListener("touchstart", handler, true);
      }
    };
    document.addEventListener("mousedown", handler, true);
    document.addEventListener("touchstart", handler, true);
  }

  if (state.profileOpen && pop) {
    const body = pop.querySelector(".p-pop-body");
    body && body.focus && body.focus();
  }
}


function render() {
  const root = document.getElementById("app");
  if (!root) return;

  // Gate: Auth first
  if (!state.isAuthenticated) {
    root.innerHTML = loginScreen();

    // bind actions & live inputs for login screen
    root.querySelectorAll("[data-action]").forEach(el => {
      const action = el.getAttribute("data-action");

      el.addEventListener("click", (e) => {
        if (e) e.preventDefault();
        if (action === "chat-submit") return;
        handleAction(el, action);
      });

      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
        el.addEventListener("input", () => handleAction(el, action));
        el.addEventListener("change", () => handleAction(el, action));
        el.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && (action === "login-email" || action === "login-password")) {
            e.preventDefault();
            handleAction(el, "submit-login");
          }
        });
      }
    });

    focusLoginOnRender(root);
    updateLoginUI(root);
    return;
  }

  // App shell
  root.innerHTML = `
    ${header()}
    <main class="main">
      <div class="container">
        ${content()}
      </div>
    </main>
    ${footerNav()}
    ${fab()}
  `;

  // bind click actions
  root.querySelectorAll("[data-action]").forEach(el => {
    const action = el.getAttribute("data-action");

    el.addEventListener("click", (e) => {
      if (e) e.preventDefault();
      if (action === "chat-submit") return;
      handleAction(el, action);
    });

    if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
      el.addEventListener("input", () => handleAction(el, action));
      el.addEventListener("change", () => handleAction(el, action));
    }
  });

  wireGlobalProfileHandlers(root);
  wireGlobalNotificationsHandlers && wireGlobalNotificationsHandlers(root);

  // chat submit
  const chatForm = root.querySelector("#chat-form");
  if (chatForm) {
    chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = root.querySelector("#chat-input");
      if (!input) return;
      const txt = input.value.trim();
      if (!txt) return;
      addChatUser(txt);
      input.value = "";
      // simulate assistant response
      setTimeout(() => addChatBot("Entendi! Vou te ajudar com isso."), 450);
    });
  }
}

document.addEventListener("DOMContentLoaded", render);
