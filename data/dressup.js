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

const ROPA = {
  arriba: [   // remeras de demostración (PNG de 730x1790 con la prenda ya ajustada a la modelo)
    { nombre: "remera pentagrama", src: "assets/dressup/arriba-pentagrama.webp" },
    { nombre: "remera gatitos", src: "assets/dressup/arriba-gatitos.webp" },
  ],
  abajo: [   // prendas de demostración (PNG de 730x1790 con la prenda ya ubicada sobre la modelo)
    { nombre: "short rosa", src: "assets/dressup/abajo-short-rosa.webp" },
    { nombre: "short lunares", src: "assets/dressup/abajo-short-lunares.webp" },
    { nombre: "pollera negra", src: "assets/dressup/abajo-pollera-negra.webp" },
  ],
  zapatos: [   // zapatos de demostración (PNG de 730x1790 con cada zapato sobre su pie)
    { nombre: "zapatos moño", src: "assets/dressup/zapatos-mona.webp" },
    { nombre: "zapatillas negras", src: "assets/dressup/zapatillas-negras.webp" },
    { nombre: "botas negras", src: "assets/dressup/botas-negras.webp" },
  ],
};
