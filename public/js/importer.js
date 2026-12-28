/* =====================================
   TIKTOK WRAPPED
   IMPORTER.JS
   Recebe e abre arquivos JSON e ZIP
   (os dados não saem do navegador)
   ===================================== */

(function () {
    "use strict";

    const MAX_SIZE = 200 * 1024 * 1024; // 200 MB

    function parseJSON(text, name) {
        try {
            // Remove o marcador invisível que alguns arquivos têm no início
            return JSON.parse(text.replace(/^\uFEFF/, ""));
        } catch (error) {
            throw new Error("O arquivo " + name + " não é um JSON válido.");
        }
    }

    const Importer = {

        async readFile(file) {
            if (!file) {
                throw new Error("Nenhum arquivo foi escolhido.");
            }

            if (file.size > MAX_SIZE) {
                throw new Error("O arquivo é maior que 200 MB.");
            }

            const name = file.name.toLowerCase();

            if (name.endsWith(".json")) {
                const data = parseJSON(await file.text(), file.name);
                return { data, files: [file.name] };
            }

            if (name.endsWith(".zip")) {
                return this.readZip(file);
            }

            throw new Error("Envie um arquivo .json ou .zip.");
        },

        async readZip(file) {
            if (!window.JSZip) {
                throw new Error("A biblioteca JSZip não foi carregada.");
            }

            let zip;

            try {
                zip = await window.JSZip.loadAsync(file);
            } catch (error) {
                throw new Error("Não foi possível abrir o ZIP.");
            }

            const entries = Object.values(zip.files).filter(entry =>
                !entry.dir &&
                !entry.name.startsWith("__MACOSX") &&
                entry.name.toLowerCase().endsWith(".json")
            );

            if (!entries.length) {
                throw new Error(
                    "O ZIP não tem arquivos JSON. Ao pedir seus dados " +
                    "no TikTok, escolha o formato JSON (não TXT)."
                );
            }

            const contents = {};

            for (const entry of entries) {
                const text = await entry.async("string");
                contents[entry.name] = parseJSON(text, entry.name);
            }

            const files = Object.keys(contents);
            const data = files.length === 1 ? contents[files[0]] : contents;

            return { data, files };
        }
    };

    window.TikTokImporter = Importer;

})();
