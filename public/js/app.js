/* TikTok Wrapped - liga a página ao importador e ao analisador */
(function () {
    "use strict";

    const $ = id => document.getElementById(id);
    const LABELS = {
        videos: "Vídeos assistidos", likes: "Curtidas",
        favorites: "Vídeos favoritos", shares: "Compartilhamentos",
        comments: "Comentários", messages: "Mensagens",
        sent: "Mensagens enviadas", followers: "Novos seguidores",
        following: "Começou a seguir"
    };
    let imported = null;
    let isDemo = false;

    function load(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = src;
            script.onload = resolve;
            script.onerror = () => reject(new Error("Falha ao carregar " + src));
            document.head.appendChild(script);
        });
    }

    const ready = Promise.all([
        load("https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"),
        load("js/importer.js"),
        load("js/analyzer.js")
    ]);
    ready.catch(error => say(error.message));

    function say(text) {
        $("app-message").textContent = text;
    }

    function add(parent, tag, text, className) {
        const el = document.createElement(tag);
        if (text !== undefined) el.textContent = text;
        if (className) el.className = className;
        parent.appendChild(el);
        return el;
    }

    function show() {
        if (!imported) {
            say("Selecione seu arquivo ou use a demonstração.");
            return;
        }
        const period = $("period").value;
        const { stats, topChats } = window.TikTokAnalyzer.analyze(
            imported, period, $("username").value
        );

        $("results")?.remove();
        const box = document.createElement("section");
        box.id = "results";
        $("criar").after(box);

        add(box, "h2", (isDemo ? "DEMONSTRAÇÃO · " : "") +
            (period === "all" ? "Todo o seu histórico" : "Seu " + period));

        const grid = add(box, "div", undefined, "stats");
        const missing = [];

        Object.entries(LABELS).forEach(([id, label]) => {
            if (stats[id] === null) {
                missing.push(label);
                return;
            }
            const card = add(grid, "article", undefined, "stat");
            add(card, "strong", stats[id].toLocaleString("pt-BR"));
            add(card, "span", label);
        });

        if (topChats.length) {
            add(box, "h3", "Com quem você mais conversou");
            const list = add(box, "ol");
            topChats.forEach(c =>
                add(list, "li", c.name + " — " + c.total + " mensagens"));
        }
        if (missing.length) {
            add(box, "p", "Não encontrado no arquivo: " + missing.join(", ") + ".");
        }
        say("");
        box.scrollIntoView({ behavior: "smooth" });
    }

    $("profile-form").addEventListener("submit", e => e.preventDefault());
    $("create-button").addEventListener("click", show);

    $("data-file").addEventListener("change", async event => {
        const file = event.target.files[0];
        if (!file) return;
        imported = null;
        $("results")?.remove();
        $("file-info").textContent = "Lendo " + file.name + "...";
        try {
            await ready;
            imported = (await window.TikTokImporter.readFile(file)).data;
            isDemo = false;
            $("file-info").textContent = file.name + " carregado ✓";
            show();
        } catch (error) {
            $("file-info").textContent = error.message;
        }
        event.target.value = "";
    });

    $("demo-button").addEventListener("click", async () => {
        try {
            await ready;
        } catch (error) {
            return;
        }
        const make = n => Array.from({ length: n },
            () => ({ Date: "2026-05-10 12:00:00", From: "amigo" }));
        imported = {
            VideoList: make(840), ItemFavoriteList: make(215),
            ShareHistoryList: make(64), CommentsList: make(31),
            "Chat History with amiga_ficticia:": make(120),
            "Chat History with amigo_ficticio:": make(45)
        };
        isDemo = true;
        $("period").value = "2026";
        show();
    });
})();
