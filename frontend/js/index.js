(function () {
    const sessao = getSessao();
    if (!sessao || sessao.papel === "ADMIN") {
        window.location.replace("login.html");
        return;
    }

    const destino = PAGINAS_POR_PAPEL[sessao.papel];
    if (!destino) {
        clearToken();
        window.location.replace("login.html");
        return;
    }

    window.location.replace(destino);
})();
