/** Configura navegação acessível por abas e retorna função programática abrirAba(nome). */
export function configurarAbas(aoAbrir) {
    function abrirAba(nome) {
        document.querySelectorAll(".aba").forEach((b) =>
            b.setAttribute("aria-selected", String(b.dataset.aba === nome))
        );
        document.querySelectorAll('[role="tabpanel"]').forEach((p) => {
            p.hidden = p.id !== `aba-${nome}`;
        });
        if (aoAbrir) aoAbrir(nome);
    }

    document.querySelectorAll(".aba").forEach((b) =>
        b.addEventListener("click", () => abrirAba(b.dataset.aba))
    );

    return abrirAba;
}
