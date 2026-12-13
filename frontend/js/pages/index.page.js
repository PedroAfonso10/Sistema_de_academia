import { clearToken, getSessao } from "../core/auth.storage.js";
import { PAGINAS_POR_PAPEL } from "../core/config.js";

const sessao = getSessao();
if (!sessao || sessao.papel === "ADMIN") {
    window.location.replace("login.html");
} else {
    const destino = PAGINAS_POR_PAPEL[sessao.papel];
    if (!destino) {
        clearToken();
        window.location.replace("login.html");
    } else {
        window.location.replace(destino);
    }
}
