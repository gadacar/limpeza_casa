// ==========================================================================
//  Limpeza da Casa — lógica do app
// ==========================================================================

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ---------- Utilidades de semana (ISO week, ex: "2026-W23") ----------------
function getSemanaId(d = new Date()) {
  const data = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  // quinta-feira da semana define o ano ISO
  const dia = data.getUTCDay() || 7;
  data.setUTCDate(data.getUTCDate() + 4 - dia);
  const inicioAno = new Date(Date.UTC(data.getUTCFullYear(), 0, 1));
  const semana = Math.ceil(((data - inicioAno) / 86400000 + 1) / 7);
  return `${data.getUTCFullYear()}-W${String(semana).padStart(2, "0")}`;
}

// Número absoluto de semanas (para o rodízio girar de forma contínua)
function semanaAbsoluta(d = new Date()) {
  const base = Date.UTC(2024, 0, 1); // segunda-feira de referência
  const hoje = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.floor((hoje - base) / (7 * 86400000));
}

function intervaloSemana(d = new Date()) {
  const data = new Date(d);
  const dia = data.getDay() || 7;
  const seg = new Date(data); seg.setDate(data.getDate() - dia + 1);
  const dom = new Date(seg); dom.setDate(seg.getDate() + 6);
  const fmt = (x) => x.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  return `${fmt(seg)} a ${fmt(dom)}`;
}

// ---------- Rodízio automático --------------------------------------------
// Cada semana gira: pessoa i recebe o cômodo (i + deslocamento) % 3.
// Garante que ninguém repete o mesmo cômodo de uma semana pra outra
// e que os 3 cômodos são sempre distribuídos sem repetição.
function escalaDaSemana(d = new Date()) {
  const desloc = semanaAbsoluta(d) % COMODOS.length;
  return PESSOAS.map((pessoa, i) => ({
    pessoa,
    comodo: COMODOS[(i + desloc) % COMODOS.length],
  }));
}

const SEMANA = getSemanaId();

// ---------- Toast ----------------------------------------------------------
let toastTimer;
function toast(msg, erro = false) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.toggle("erro", erro);
  t.classList.remove("escondido");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("escondido"), 3000);
}

function configOk() {
  if (SUPABASE_URL.includes("SEU-PROJETO") || SUPABASE_ANON_KEY.includes("COLE_AQUI")) {
    toast("⚠️ Configure o Supabase em config.js", true);
    return false;
  }
  return true;
}

// ==========================================================================
//  ABA: ESCALA
// ==========================================================================
async function carregarEscala() {
  const escala = escalaDaSemana();
  const container = document.getElementById("lista-escala");

  // busca conclusões da semana atual
  let concluidos = {};
  if (configOk()) {
    const { data, error } = await sb
      .from("conclusoes")
      .select("comodo, concluido")
      .eq("semana", SEMANA);
    if (error) toast("Erro ao carregar escala", true);
    else (data || []).forEach((r) => { concluidos[r.comodo] = r.concluido; });
  }

  const icones = { Sala: "🛋️", Cozinha: "🍳", Banheiro: "🚽" };
  container.innerHTML = "";
  escala.forEach(({ pessoa, comodo }) => {
    const feito = !!concluidos[comodo];
    const card = document.createElement("div");
    card.className = "card" + (feito ? " concluido" : "");
    card.innerHTML = `
      <div class="icone">${icones[comodo] || "🧽"}</div>
      <div class="info">
        <div class="comodo">${comodo}</div>
        <div class="pessoa">Responsável: <b>${pessoa}</b></div>
      </div>
      <button class="check" title="Marcar como limpo">${feito ? "✓" : ""}</button>
    `;
    card.querySelector(".check").addEventListener("click", () => alternarConclusao(comodo, !feito));
    container.appendChild(card);
  });
}

async function alternarConclusao(comodo, novoValor) {
  if (!configOk()) return;
  const { error } = await sb.from("conclusoes").upsert(
    {
      semana: SEMANA,
      comodo,
      concluido: novoValor,
      concluido_em: novoValor ? new Date().toISOString() : null,
    },
    { onConflict: "semana,comodo" }
  );
  if (error) { toast("Não foi possível salvar", true); return; }
  toast(novoValor ? `${comodo} marcado como limpo ✅` : `${comodo} desmarcado`);
  carregarEscala();
}

// ==========================================================================
//  ABA: ADVERTÊNCIAS (louça suja)
// ==========================================================================
const formAdv = document.getElementById("form-adv");

// ---------- Compressão de imagem (no navegador, antes do upload) -----------
// Reduz a resolução (máx. 1024px no maior lado) e reencoda em JPEG com
// qualidade baixa. A qualidade visual não é prioridade — o objetivo é
// ocupar o mínimo de espaço possível no Storage.
function comprimirImagem(arquivo, { maxLado = 400, qualidade = 0.5 } = {}) {
  return new Promise((resolve, reject) => {
    if (!arquivo.type.startsWith("image/")) { resolve(arquivo); return; }
    const img = new Image();
    const url = URL.createObjectURL(arquivo);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > height && width > maxLado) {
        height = Math.round((height * maxLado) / width);
        width = maxLado;
      } else if (height > maxLado) {
        width = Math.round((width * maxLado) / height);
        height = maxLado;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d").drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) { reject(new Error("Falha ao comprimir imagem")); return; }
          // Se a compressão não ajudou, mantém o original.
          resolve(blob.size < arquivo.size ? blob : arquivo);
        },
        "image/jpeg",
        qualidade
      );
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Imagem inválida")); };
    img.src = url;
  });
}

document.getElementById("btn-nova-adv").addEventListener("click", () => {
  formAdv.classList.remove("escondido");
  document.getElementById("btn-nova-adv").classList.add("escondido");
});
document.getElementById("btn-cancelar-adv").addEventListener("click", resetForm);

function resetForm() {
  formAdv.reset();
  formAdv.classList.add("escondido");
  document.getElementById("btn-nova-adv").classList.remove("escondido");
}

formAdv.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!configOk()) return;

  const pessoa = document.getElementById("adv-pessoa").value;
  const descricao = document.getElementById("adv-descricao").value.trim();
  const arquivo = document.getElementById("adv-foto").files[0];

  if (!pessoa && !descricao && !arquivo) {
    toast("Preencha ao menos um campo", true);
    return;
  }

  const btn = document.getElementById("btn-salvar-adv");
  btn.disabled = true; btn.textContent = "Salvando…";

  try {
    let foto_url = null;
    if (arquivo) {
      const comprimida = await comprimirImagem(arquivo);
      const ext = comprimida === arquivo ? arquivo.name.split(".").pop() : "jpg";
      const nome = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: upErr } = await sb.storage.from(BUCKET_FOTOS).upload(nome, comprimida, {
        cacheControl: "3600",
        contentType: comprimida.type || arquivo.type,
        upsert: false,
      });
      if (upErr) throw upErr;
      const { data } = sb.storage.from(BUCKET_FOTOS).getPublicUrl(nome);
      foto_url = data.publicUrl;
    }

    const { error } = await sb.from("advertencias").insert({
      pessoa: pessoa || null,
      descricao: descricao || null,
      foto_url,
    });
    if (error) throw error;

    toast("Advertência registrada ⚠️");
    resetForm();
    carregarAdvertencias();
  } catch (err) {
    console.error(err);
    toast("Erro ao salvar advertência", true);
  } finally {
    btn.disabled = false; btn.textContent = "Salvar advertência";
  }
});

async function carregarAdvertencias() {
  const container = document.getElementById("lista-adv");
  if (!configOk()) { container.innerHTML = ""; return; }

  const { data, error } = await sb
    .from("advertencias")
    .select("*")
    .order("criado_em", { ascending: false });

  if (error) { container.innerHTML = `<div class="vazio">Erro ao carregar.</div>`; return; }
  if (!data || data.length === 0) {
    container.innerHTML = `<div class="vazio">Nenhuma advertência. Louça em dia! 🎉</div>`;
    return;
  }

  container.innerHTML = "";
  data.forEach((a) => {
    const card = document.createElement("div");
    card.className = "adv-card" + (a.resolvido ? " resolvido" : "");
    const dataFmt = new Date(a.criado_em).toLocaleString("pt-BR", {
      day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
    });
    card.innerHTML = `
      ${a.foto_url ? `<img src="${a.foto_url}" alt="Foto da louça" loading="lazy" />` : ""}
      <div class="corpo">
        <div class="topo">
          <span class="pessoa-tag">${a.resolvido ? "✓ " : ""}${a.pessoa || "Não definido"}</span>
          <span class="data">${dataFmt}</span>
        </div>
        ${a.descricao ? `<div class="desc">${escapeHtml(a.descricao)}</div>` : ""}
        <div class="acoes">
          ${a.resolvido
            ? `<button class="btn-resolver" data-acao="reabrir">↺ Reabrir</button>`
            : `<button class="btn-resolver" data-acao="resolver">✓ Louça lavada</button>`}
          <button class="btn-excluir" data-acao="excluir">🗑 Excluir</button>
        </div>
      </div>
    `;
    card.querySelectorAll(".acoes button").forEach((b) => {
      b.addEventListener("click", () => acaoAdvertencia(a, b.dataset.acao));
    });
    container.appendChild(card);
  });
}

async function acaoAdvertencia(adv, acao) {
  if (acao === "excluir") {
    if (!confirm("Excluir esta advertência?")) return;
    const { error } = await sb.from("advertencias").delete().eq("id", adv.id);
    if (error) { toast("Erro ao excluir", true); return; }
    toast("Advertência excluída");
  } else {
    const resolvido = acao === "resolver";
    const { error } = await sb.from("advertencias").update({ resolvido }).eq("id", adv.id);
    if (error) { toast("Erro ao atualizar", true); return; }
    toast(resolvido ? "Marcada como resolvida ✅" : "Advertência reaberta");
  }
  carregarAdvertencias();
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

// ==========================================================================
//  Navegação entre abas
// ==========================================================================
document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("ativo"));
    document.querySelectorAll(".aba").forEach((a) => a.classList.remove("ativa"));
    tab.classList.add("ativo");
    document.getElementById(tab.dataset.tab).classList.add("ativa");
  });
});

// ==========================================================================
//  Tempo real — todos os celulares atualizam juntos
// ==========================================================================
function ativarTempoReal() {
  if (!configOk()) return;
  sb.channel("mudancas")
    .on("postgres_changes", { event: "*", schema: "public", table: "conclusoes" }, carregarEscala)
    .on("postgres_changes", { event: "*", schema: "public", table: "advertencias" }, carregarAdvertencias)
    .subscribe();
}

// ---------- Início ---------------------------------------------------------
document.getElementById("semana-label").textContent =
  `Semana ${SEMANA.replace("-W", " · semana ")} (${intervaloSemana()})`;
carregarEscala();
carregarAdvertencias();
ativarTempoReal();
