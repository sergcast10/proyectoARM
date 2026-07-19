const axios = require('axios');
const qs = require('qs');

class WhoService {
  constructor() {
    this.tokenUrl = 'https://icdaccessmanagement.who.int/connect/token';
    this.apiUrl = 'https://id.who.int/icd/release/11/2023-01/mms';
    this.accessToken = null;
    this.tokenExpiration = null;
  }

  get clientId() { return process.env.WHO_CLIENT_ID; }
  get clientSecret() { return process.env.WHO_CLIENT_SECRET; }

  /**
   * Obtiene o renueva el token de acceso OAuth2 de la OMS
   */
  async getAccessToken() {
    // Si ya tenemos un token válido, no pedimos otro
    if (this.accessToken && this.tokenExpiration && Date.now() < this.tokenExpiration) {
      return this.accessToken;
    }

    if (!this.clientId || !this.clientSecret) {
      console.warn("⚠️ WHO_CLIENT_ID o WHO_CLIENT_SECRET no configurados. Usando modo offline para CIE-11.");
      return null;
    }

    try {
      const data = qs.stringify({
        'grant_type': 'client_credentials',
        'scope': 'icdapi_access',
        'client_id': this.clientId,
        'client_secret': this.clientSecret
      });

      const response = await axios.post(this.tokenUrl, data, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });

      this.accessToken = response.data.access_token;
      // Guardar expiración (normalmente 1 hora, restamos un margen de seguridad)
      this.tokenExpiration = Date.now() + (response.data.expires_in * 1000) - 60000;
      
      console.log("✅ Token de la OMS (ICD-API) obtenido con éxito");
      return this.accessToken;
    } catch (error) {
      console.error("❌ Error al obtener token de la OMS:", error.response?.data || error.message);
      return null;
    }
  }

  /**
   * Busca diagnósticos en el catálogo oficial de la OMS
   * @param {string} query - Término de búsqueda (ej. 'Diabetes')
   */
  async buscarDiagnosticos(query) {
    const token = await this.getAccessToken();
    if (!token) return [];

    try {
      const response = await axios.get(`${this.apiUrl}/search`, {
        params: {
          q: query,
          useFlexisearch: true,
          flatResults: true
        },
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Accept-Language': 'es', // Por defecto en español
          'API-Version': 'v2'
        }
      });

      // La API de la OMS devuelve una estructura compleja, la simplificamos para el frontend
      const results = response.data.destinationEntities || [];
      return results.map(item => ({
        idEnfermedad: item.theCode || 'N/A',
        nombre: item.title?.replace(/<[^>]*>?/gm, '') || 'Sin título', // Limpiar HTML de la respuesta
        descripcion: item.definition?.replace(/<[^>]*>?/gm, '') || '',
        score: item.score
      })).filter(item => item.idEnfermedad !== 'N/A');

    } catch (error) {
      console.error("❌ Error en búsqueda ICD-API:", error.response?.data || error.message);
      return [];
    }
  }
}

module.exports = new WhoService();
