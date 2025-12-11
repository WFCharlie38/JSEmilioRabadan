export const API = {
  _db: [],

  guardarProducto(producto) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (this._db.some(p => p.id === producto.id)) {
          return reject("Error: El ID ya existe");
        }
        this._db.push({
          id: producto.id,
          nombre: producto.nombre,
          descripcion: producto.descripcion,
          precio: producto.precio,
          imagen: producto.imagen
        });
        resolve("Producto guardado");
      }, 2000); // 2s
    });
  },

  borrarProducto(id) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (Math.random() < 0.10) {
          return reject("Error del servidor al borrar");
        }
        this._db = this._db.filter(p => p.id !== id);
        resolve("Producto borrado");
      }, 1500); // 1.5s
    });
  },

  listar() {
    return this._db.slice();
  }
};
