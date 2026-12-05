// ============================================================
// DRESS UP — la modelo y la ropa son capas PNG transparentes
// que miden EXACTAMENTE 730 x 1790 px (la prenda dibujada en su lugar
// sobre el cuerpo). Se apilan en la misma posición y por eso calzan solas.
// Orden de capas: modelo → abajo → arriba → zapatos.
//
// Para usar tus prendas: poné los PNG en assets/dressup/ y cambiá solo el `src`:
//   { nombre: "remera rosa", src: "assets/dressup/arriba-1.png" }
// Una parte sin prendas (lista vacía) queda apagada en el closet.
// Cada parte (arriba, abajo, zapatos) puede tener las prendas que quieras. La modelo queda fija; las prendas se arrastran.
// ============================================================
const MODELO = "assets/dressup/modelo.webp";

// La ropa del closet son los productos de la tienda (los que sube la dueña desde el panel): se suman solos según su categoría.
// Esta lista queda vacía a propósito; si algún día querés una prenda propia, agregala acá con { nombre, src } (PNG de 730 x 1790).
const ROPA = { arriba: [], abajo: [], zapatos: [] };
