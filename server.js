/**
 * Logistics Monitor - Backend
 * API sencilla en memoria que expone servicios logísticos.
 *
 * Endpoints:
 *  GET /api/services            -> lista completa (con filtros opcionales por query string)
 *  GET /api/services/:id        -> detalle de un servicio
 *  GET /api/health               -> chequeo simple del estado del servidor
 *
 * Filtros soportados en /api/services:
 *  ?estado=Activo
 *  ?cliente=Nestlé
 *  ?nivelAlarma=Alta
 *  ?search=texto  -> busca en placa, conductor, origen y destino
 */

import express from "express";
import cors from "cors";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;

// Middlewares globales
app.use(cors());
app.use(express.json());

// Carga de datos simulados desde archivo JSON (en memoria mientras corre el servidor)
const dataPath = path.join(__dirname, "data", "services.json");
const services = JSON.parse(readFileSync(dataPath, "utf-8"));

/**
 * Aplica una comparación de texto sin distinguir mayúsculas/minúsculas
 * ni tildes, para que los filtros sean más amigables.
 */
const normalize = (text) =>
  text
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

// Ruta de salud, útil para verificar que el backend está corriendo
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", total: services.length });
});

// Listado completo de servicios, con filtros opcionales
app.get("/api/services", (req, res) => {
  const { estado, cliente, nivelAlarma, search } = req.query;

  let resultado = [...services];

  if (estado) {
    resultado = resultado.filter(
      (s) => normalize(s.estado) === normalize(estado)
    );
  }

  if (cliente) {
    resultado = resultado.filter(
      (s) => normalize(s.cliente) === normalize(cliente)
    );
  }

  if (nivelAlarma) {
    resultado = resultado.filter(
      (s) => normalize(s.nivelAlarma) === normalize(nivelAlarma)
    );
  }

  if (search) {
    const term = normalize(search);
    resultado = resultado.filter(
      (s) =>
        normalize(s.placa).includes(term) ||
        normalize(s.conductor).includes(term) ||
        normalize(s.origen).includes(term) ||
        normalize(s.destino).includes(term)
    );
  }

  res.json(resultado);
});

// Detalle de un servicio puntual
app.get("/api/services/:id", (req, res) => {
  const id = Number(req.params.id);
  const servicio = services.find((s) => s.id === id);

  if (!servicio) {
    return res.status(404).json({ message: "Servicio no encontrado" });
  }

  res.json(servicio);
});

// Manejo de rutas no encontradas
app.use((req, res) => {
  res.status(404).json({ message: "Ruta no encontrada" });
});

app.listen(PORT, () => {
  console.log(`Logistics Monitor API corriendo en http://localhost:${PORT}`);
});
