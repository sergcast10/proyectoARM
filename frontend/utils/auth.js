//para guardar el token y el rol del usuario
export function guardarSesion({ token, nickname }) {
  localStorage.setItem('token', token);
  localStorage.setItem('nickname', nickname);
}
//para obtener el token y rol del usuario
export function obtenerToken() {
  return localStorage.getItem('token');
}
//para obtener el nickname del usuario
export function obtenerRolDesdeToken() {
  const token = obtenerToken();
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.rol;
  } catch {
    return null;
  }
}

export function cerrarSesion() {
  localStorage.clear();
}