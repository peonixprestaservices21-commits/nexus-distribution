const express = require("express");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");
const app = express();
const PORT = process.env.PORT || 3002;
app.use(cors());
app.use(express.json());
const produits = [
  { id: uuidv4(), nom: "Riz parfume 25kg", categorie: "alimentaire", unite: "sac", prix_unitaire: 18500, prix_gros: 17000, qmin_gros: 10, stock: 450, vendeur: "DIALLO Import", ville: "dakar" },
  { id: uuidv4(), nom: "Mil local 50kg", categorie: "alimentaire", unite: "sac", prix_unitaire: 22000, prix_gros: 20000, qmin_gros: 5, stock: 280, vendeur: "NDIAYE Agro", ville: "kaolack" },
  { id: uuidv4(), nom: "Sucre 50kg", categorie: "alimentaire", unite: "sac", prix_unitaire: 28000, prix_gros: 26500, qmin_gros: 10, stock: 600, vendeur: "NDIAYE Agro", ville: "kaolack" },
  { id: uuidv4(), nom: "Huile vegetale 20L", categorie: "alimentaire", unite: "carton", prix_unitaire: 35000, prix_gros: 32000, qmin_gros: 5, stock: 120, vendeur: "DIALLO Import", ville: "dakar" },
  { id: uuidv4(), nom: "Basin riche ballot 50m", categorie: "textile", unite: "ballot", prix_unitaire: 85000, prix_gros: 75000, qmin_gros: 3, stock: 85, vendeur: "BA Textile", ville: "touba" },
  { id: uuidv4(), nom: "Wax Holland 12 yards", categorie: "textile", unite: "piece", prix_unitaire: 22000, prix_gros: 19000, qmin_gros: 20, stock: 340, vendeur: "BA Textile", ville: "touba" },
  { id: uuidv4(), nom: "Ciment 50kg palette", categorie: "batiment", unite: "palette", prix_unitaire: 680000, prix_gros: 650000, qmin_gros: 2, stock: 45, vendeur: "SOW BTP", ville: "thies" },
  { id: uuidv4(), nom: "Fer beton 10mm barre", categorie: "batiment", unite: "piece", prix_unitaire: 4200, prix_gros: 3800, qmin_gros: 100, stock: 1200, vendeur: "SOW BTP", ville: "thies" },
  { id: uuidv4(), nom: "Engrais NPK 50kg", categorie: "agriculture", unite: "sac", prix_unitaire: 24000, prix_gros: 21500, qmin_gros: 10, stock: 380, vendeur: "NDIAYE Agro", ville: "kaolack" },
  { id: uuidv4(), nom: "Smartphone Android carton x10", categorie: "electronique", unite: "carton", prix_unitaire: 890000, prix_gros: 820000, qmin_gros: 5, stock: 32, vendeur: "TECH Afrique", ville: "dakar" }
];
const commandes = [];
const relais = [
  { id: uuidv4(), nom: "Epicerie Diarra Medina", ville: "dakar", telephone: "+221771010101", horaires: "07h-22h" },
  { id: uuidv4(), nom: "Boutique Coumba Parcelles", ville: "dakar", telephone: "+221783020202", horaires: "08h-21h" },
  { id: uuidv4(), nom: "Depot Ali Thies Centre", ville: "thies", telephone: "+221776050505", horaires: "07h-20h" },
  { id: uuidv4(), nom: "Commerce Serigne Touba", ville: "touba", telephone: "+221777060606", horaires: "07h-23h" }
];
app.get("/", (req, res) => res.json({ module: "NEXUS Distribution", version: "1.0.0", status: "operational", produits: produits.length, by: "AfrikaStudio Dakar 2025" }));
app.get("/health", (req, res) => res.json({ status: "ok", produits: produits.length, commandes: commandes.length, relais: relais.length }));
app.get("/produits", (req, res) => {
  const { categorie, ville, prix_max } = req.query;
  let liste = [...produits];
  if (categorie) liste = liste.filter(p => p.categorie === categorie);
  if (ville) liste = liste.filter(p => p.ville === ville.toLowerCase());
  if (prix_max) liste = liste.filter(p => p.prix_unitaire <= parseInt(prix_max));
  res.json({ success: true, total: liste.length, produits: liste });
});
app.get("/produits/:id", (req, res) => {
  const p = produits.find(p => p.id === req.params.id);
  if (!p) return res.status(404).json({ success: false, message: "Produit introuvable" });
  res.json({ success: true, data: p });
});
app.post("/produits", (req, res) => {
  const { nom, categorie, unite, prix_unitaire, stock, vendeur, ville } = req.body;
  if (!nom || !categorie || !prix_unitaire) return res.status(400).json({ success: false, message: "Champs requis manquants" });
  const p = { id: uuidv4(), nom, categorie, unite: unite || "piece", prix_unitaire: parseInt(prix_unitaire), prix_gros: parseInt(prix_unitaire) * 0.9, qmin_gros: 10, stock: parseInt(stock) || 0, vendeur: vendeur || "Vendeur NEXUS", ville: ville || "dakar" };
  produits.push(p);
  res.status(201).json({ success: true, message: "Produit ajoute", data: p });
});
app.post("/commandes", (req, res) => {
  const { acheteur_nom, acheteur_telephone, produit_id, quantite, ville } = req.body;
  if (!acheteur_nom || !acheteur_telephone || !produit_id || !quantite) return res.status(400).json({ success: false, message: "Champs requis manquants" });
  const produit = produits.find(p => p.id === produit_id);
  if (!produit) return res.status(404).json({ success: false, message: "Produit introuvable" });
  if (produit.stock < parseInt(quantite)) return res.status(400).json({ success: false, message: "Stock insuffisant: " + produit.stock + " " + produit.unite });
  const prix = parseInt(quantite) >= produit.qmin_gros ? produit.prix_gros : produit.prix_unitaire;
  const total = prix * parseInt(quantite);
  const commission = Math.round(total * 0.02);
  const cmd = { id: uuidv4(), reference: "CMD-" + Date.now().toString().slice(-6), acheteur_nom, acheteur_telephone, produit_id, produit_nom: produit.nom, quantite: parseInt(quantite), unite: produit.unite, prix_unitaire: prix, montant_total: total, commission_nexus: commission, statut: "en_attente", created_at: new Date().toISOString() };
  commandes.push(cmd);
  produit.stock -= parseInt(quantite);
  res.status(201).json({ success: true, message: "Commande " + cmd.reference + " creee", data: cmd, paiement: { methode: "Wave / Orange Money", montant: total + " FCFA", instructions: "Payez " + total.toLocaleString() + " FCFA via Wave. Reference: " + cmd.reference } });
});
app.get("/commandes", (req, res) => {
  const { statut } = req.query;
  let liste = [...commandes];
  if (statut) liste = liste.filter(c => c.statut === statut);
  res.json({ success: true, total: liste.length, commandes: liste });
});
app.patch("/commandes/:id/statut", (req, res) => {
  const cmd = commandes.find(c => c.id === req.params.id);
  if (!cmd) return res.status(404).json({ success: false, message: "Commande introuvable" });
  cmd.statut = req.body.statut || cmd.statut;
  res.json({ success: true, data: cmd });
});
app.get("/relais", (req, res) => {
  const { ville } = req.query;
  let liste = [...relais];
  if (ville) liste = liste.filter(r => r.ville === ville.toLowerCase());
  res.json({ success: true, total: liste.length, relais: liste });
});
app.get("/stats", (req, res) => {
  const volume = commandes.reduce((s, c) => s + c.montant_total, 0);
  res.json({ success: true, data: { produits_total: produits.length, commandes_total: commandes.length, commandes_attente: commandes.filter(c => c.statut === "en_attente").length, volume_total: volume + " FCFA", commission_nexus: Math.round(volume * 0.02) + " FCFA", relais_actifs: relais.length } });
});
app.listen(PORT, () => console.log("NEXUS Distribution demarre sur port " + PORT));
module.exports = app;
