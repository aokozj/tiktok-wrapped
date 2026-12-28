/* TikTok Wrapped - análise: só conta listas com nomes conhecidos */
(function () {
    "use strict";

    const LISTS = {
        videolist: "videos",
        itemfavoritelist: "likes",
        favoritevideolist: "favorites",
        sharehistorylist: "shares",
        commentslist: "comments",
        fanslist: "followers",
        following: "following"
    };

    const field = (item, name) => item &&
        (item[name] ?? item[name.toLowerCase()]);

    function collect(data) {
        const lists = {};
        const chats = {};

        (function walk(value) {
            if (!value || typeof value !== "object") return;
            Object.entries(value).forEach(([key, item]) => {
                const id = LISTS[key.toLowerCase()];
                const chat = key.match(/^chat history with (.+?):?$/i);

                if (Array.isArray(item) && chat) {
                    chats[chat[1]] = (chats[chat[1]] || []).concat(item);
                } else if (Array.isArray(item) && id) {
                    lists[id] = (lists[id] || []).concat(item);
                } else {
                    walk(item);
                }
            });
        })(data);

        return { lists, chats };
    }

    window.TikTokAnalyzer = {
        // period: "2026", "2025"... ou "all" (datas como vêm no arquivo)
        analyze(data, period = "all", username = "") {
            const { lists, chats } = collect(data);
            const inPeriod = item => period === "all" ||
                String(field(item, "Date") || "").startsWith(period);
            const stats = {};

            // null = não encontrado no arquivo (diferente de zero)
            Object.values(LISTS).forEach(id => {
                stats[id] = lists[id] ? lists[id].filter(inPeriod).length : null;
            });

            const me = username.replace(/^@/, "").trim().toLowerCase();
            let messages = 0;
            let sent = 0;

            const topChats = Object.entries(chats).map(([name, items]) => {
                const list = items.filter(inPeriod);
                messages += list.length;
                sent += list.filter(m =>
                    String(field(m, "From") || "").toLowerCase() === me
                ).length;
                return { name, total: list.length };
            }).filter(c => c.total).sort((a, b) => b.total - a.total).slice(0, 5);

            const found = Object.keys(chats).length > 0;
            stats.messages = found ? messages : null;
            stats.sent = found && sent ? sent : null;

            return { stats, topChats };
        }
    };
})();
