// Capturamos los elementos del DOM
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');

// Añadimos el evento para abrir/cerrar menú
navToggle.addEventListener('click', () => {
    navMenu.classList.toggle('active');
});

// Opcional: Cierra el menú automáticamente cuando haces clic en una opción (en móviles)
document.querySelectorAll('.nav-menu a').forEach(link => {
    link.addEventListener('click', () => {
        navMenu.classList.remove('active');
    });
});