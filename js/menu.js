const racine = new URL('../', document.currentScript.src).href;

class MenuPrincipal extends HTMLElement {
  connectedCallback() {
    // Tous les liens s'écrivent comme depuis index.html
    this.innerHTML = `
            <nav class="navbar navbar-expand-lg fixed-top bg-body-tertiary">
            <div class="container-fluid">
              <a class="navbar-brand" href="index.html">Accueil</a>
              <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarSupportedContent" aria-controls="navbarSupportedContent" aria-expanded="false" aria-label="Toggle navigation">
                <span class="navbar-toggler-icon"></span>
              </button>
              <div class="collapse navbar-collapse" id="navbarSupportedContent">
                <ul class="navbar-nav me-auto mb-2 mb-lg-0">
                  <li class="nav-item dropdown">
                    <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">Zelda Breath of the Wild</a>
                    <ul class="dropdown-menu">
                      <li><a class="dropdown-item" href="jeux-videos/zelda-breath-of-the-wild/index.html">Accueil</a></li>
                      <li><hr class="dropdown-divider"></li>
                      <li><a class="dropdown-item" href="jeux-videos/zelda-breath-of-the-wild/solution.html">Solution du jeu</a></li>
                      <li><a class="dropdown-item" href="jeux-videos/zelda-breath-of-the-wild/astuce.html">Astuce</a></li>
                      <li><a class="dropdown-item" href="jeux-videos/zelda-breath-of-the-wild/relais.html">Relais</a></li>
                      <li><a class="dropdown-item" href="jeux-videos/zelda-breath-of-the-wild/inventaire-complet.html">Inventaire complet</a></li>
                    </ul>
                  </li>
                  <li class="nav-item dropdown">
                    <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">Zelda Tears of the Kingdom</a>
                    <ul class="dropdown-menu">
                      <li><a class="dropdown-item" href="jeux-videos/zelda-tears-of-the-kingdom/index.html">Accueil</a></li>
                      <li><hr class="dropdown-divider"></li>
                      <li><a class="dropdown-item" href="jeux-videos/zelda-tears-of-the-kingdom/astuce.html">Astuce</a></li>
                      <li><a class="dropdown-item" href="jeux-videos/zelda-tears-of-the-kingdom/solution.html">Solution</a></li>
                    </ul>
                  </li>
                  <li class="nav-item dropdown">
                    <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">Minecraft</a>
                    <ul class="dropdown-menu">
                      <li><a class="dropdown-item" href="jeux-videos/minecraft/index.html">Accueil</a></li>
                      <li><hr class="dropdown-divider"></li>
                      <li><a class="dropdown-item" href="jeux-videos/minecraft/solution.html">Solution du jeu</a></li>
                      <li><a class="dropdown-item" href="jeux-videos/minecraft/astuce.html">Astuce</a></li>
                    </ul>
                  </li>
                  <li class="nav-item dropdown">
                    <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">Mario Odyssey</a>
                    <ul class="dropdown-menu">
                      <li><a class="dropdown-item" href="jeux-videos/mario-odyssey/index.html">Accueil</a></li>
                      <li><hr class="dropdown-divider"></li>
                      <li><a class="dropdown-item" href="jeux-videos/mario-odyssey/astuce.html">Astuce de jeu</a></li>
                      <li><a class="dropdown-item" href="jeux-videos/mario-odyssey/lunes/lunes.html">Emplacement des lunes</a></li>
                      <li><a class="dropdown-item" href="jeux-videos/mario-odyssey/lunes-roche-lunaire/lunes-roche-lunaire.html">Lunes de roche lunaire</a></li>
                    </ul>
                  </li>
                  <li class="nav-item dropdown">
                    <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">Mes jeux</a>
                    <ul class="dropdown-menu">
                      <li><a class="dropdown-item" href="index.html#mes-jeux">Accueil</a></li>
                      <li><hr class="dropdown-divider"></li>
                      <li><a class="dropdown-item" href="mes-jeux/platformer2d/platformer2d.html">Mon jeu 2D</a></li>
                    </ul>
                  </li>
                  <li class="nav-item dropdown">
                    <a class="nav-link dropdown-toggle" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">Mes outils</a>
                    <ul class="dropdown-menu">
                      <li><a class="dropdown-item" href="index.html#outils">Accueil</a></li>
                      <li><hr class="dropdown-divider"></li>
                      <li><a class="dropdown-item" href="mes-outils/command-block-studio.html">Command Block Studio</a></li>
                    </ul>
                  </li>
                </ul>
              </div>
            </div>
        </nav>
    `;

    // Adapte les liens à la profondeur de la page
    this.querySelectorAll('[href], [src]').forEach(el => {
      const attr = el.hasAttribute('href') ? 'href' : 'src';
      const chemin = el.getAttribute(attr);
      if (/^([a-z]+:|#|\/)/i.test(chemin)) return;
      el.setAttribute(attr, new URL(chemin, racine).href);
    });
  }
}
customElements.define('menu-principal', MenuPrincipal);