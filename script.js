// =======================================================
// LOGIQUE GLOBALE DE L'APPLICATION (SIMULATION & FLUX)
// =======================================================

window.App = {
    db: null,
    auth: null,
    userId: null,
    isDemoMode: false,
    clients: [],
    currentClientId: null,
    currentClientData: {},
    currentTab: 'clients',

    // Définition des constantes de l'application
    CONSTANTS: {
        // 1. Étapes de Qualification (Ordre A-Z)
        QUALIFICATION_STAGES: [
            { id: 'prospect', label: '1. Prospect (Nouveau Contact)', color: 'bg-gray-500' },
            { id: 'qualifie', label: '2. Prospect Qualifié', color: 'bg-sadassur-warning' }, // bg-yellow-500 remplacé par sadassur-warning
            { id: 'devis', label: '3. Devis en Cours', color: 'bg-sadassur-blue' },
            { id: 'docs', label: '4. Dossier Complet', color: 'bg-purple-500' },
            { id: 'signature', label: '5. Signature Client Reçue', color: 'bg-indigo-500' },
            { id: 'actif', label: '6. Contrat Actif (Émis)', color: 'bg-sadassur-success' },
            { id: 'refuse', label: '7. Refus / Abandon', color: 'bg-sadassur-danger' }
        ],
        // 2. Types d'Assurance
        INSURANCE_TYPES: [
            { id: 'emprunteur', label: 'Assurance Emprunteur', riskLabel: 'Capital Emprunté (€)' },
            { id: 'auto', label: 'Assurance Auto', riskLabel: 'Valeur du Véhicule (€)' },
            { id: 'habitation', label: 'Assurance Habitation', riskLabel: 'Valeur du Bien (€)' },
            { id: 'sante', label: 'Mutuelle Santé', riskLabel: 'Niveau de Garantie Souhaité (1-5)' },
            { id: 'prevoyance', label: 'Prévoyance', riskLabel: 'Montant de Rente Souhaité (€/mois)' },
        ],
        // 3. Compagnies d'Assurance Fictives
        COMPANIES: [
            { name: 'Allianz', minPriceFactor: 0.9, maxPriceFactor: 1.1 },
            { name: 'AXA', minPriceFactor: 1.0, maxPriceFactor: 1.2 },
            { name: 'Generali', minPriceFactor: 0.8, maxPriceFactor: 1.0 },
            { name: 'Crédit Mutuel Assurances', minPriceFactor: 1.1, maxPriceFactor: 1.3 },
            { name: 'SwissLife', minPriceFactor: 0.95, maxPriceFactor: 1.15 },
            { name: 'MACIF', minPriceFactor: 1.05, maxPriceFactor: 1.25 },
        ],
        // 4. Conseillers (15 Fictifs)
        ADVISORS: [
            { id: 'adv01', name: 'Dupont Jean', role: 'Senior' }, { id: 'adv02', name: 'Lefevre Sophie', role: 'Senior' },
            { id: 'adv03', name: 'Martin Lucas', role: 'Junior' }, { id: 'adv04', name: 'Dubois Chloé', role: 'Junior' },
            { id: 'adv05', name: 'Petit Marc', role: 'Expert Prévoyance' }, { id: 'adv06', name: 'Roux Camille', role: 'Junior' },
            { id: 'adv07', name: 'Thomas Antoine', role: 'Senior' }, { id: 'adv08', name: 'Gérard Emma', role: 'Expert Santé' },
            { id: 'adv09', name: 'Lopez Victor', role: 'Junior' }, { id: 'adv10', name: 'Sanchez Inès', role: 'Senior' },
            { id: 'adv11', name: 'Morel Hugo', role: 'Junior' }, { id: 'adv12', name: 'Fournier Amandine', role: 'Senior' },
            { id: 'adv13', name: 'Garcia Théo', role: 'Expert Emprunteur' }, { id: 'adv14', name: 'Simon Julie', role: 'Junior' },
            { id: 'adv15', name: 'Laurent Paul', role: 'Senior' }
        ]
    },

    // =======================================================
    // INITIALISATION ET GESTION D'ÉTAT
    // =======================================================

    // Initialisation de l'UI
    initUI: function() {
        this.populateSelects();
        this.switchTab(this.currentTab);
        // La fonction window.initFirebase est appelée dans index.html après le chargement du DOM.
    },
    
    // Fonction appelée après l'auth (ou en mode démo) pour charger les données
    initializeData: function() {
        if (!this.isDemoMode) {
            this.loadClients(); // Utilise onSnapshot si Firebase est actif
        } else {
            this.clients = this.getInitialDemoClients(); // Charge les données de démo localement
            this.renderClientList();
            this.updateAdvisorPerformance();
            this.showToast("Mode Démo Actif. Les données ne seront pas sauvegardées.", 'warning');
        }
    },

    // Remplit les <select> de l'UI (Date, Statut, Type d'Assurance)
    populateSelects: function() {
        // ... (Logique identique à celle du JS dans le fichier initial pour remplir les selects)
        // Remplir les années de naissance (pour 18 à 100 ans)
        const currentYear = new Date().getFullYear();
        const minYear = currentYear - 100;
        const maxYear = currentYear - 18;
        const yearSelect = document.getElementById('formDobYear');
        const monthSelect = document.getElementById('formDobMonth');
        const daySelect = document.getElementById('formDobDay');
        const statusSelect = document.getElementById('formClientStatus');
        const insuranceSelect = document.getElementById('formClientInsuranceType');
        
        // Années
        for (let y = maxYear; y >= minYear; y--) {
            yearSelect.innerHTML += `<option value="${y}">${y}</option>`;
        }
        
        // Mois
        const monthNames = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
        for (let m = 1; m <= 12; m++) {
            const monthName = monthNames[m - 1];
            monthSelect.innerHTML += `<option value="${String(m).padStart(2, '0')}">${monthName}</option>`;
        }

        // Jours
        for (let d = 1; d <= 31; d++) {
            daySelect.innerHTML += `<option value="${String(d).padStart(2, '0')}">${String(d).padStart(2, '0')}</option>`;
        }

        // Statuts
        document.getElementById('filter-status').innerHTML = '<option value="">Tous les Statuts</option>';
        this.CONSTANTS.QUALIFICATION_STAGES.forEach(stage => {
            statusSelect.innerHTML += `<option value="${stage.id}">${stage.label}</option>`;
            document.getElementById('filter-status').innerHTML += `<option value="${stage.id}">${stage.label}</option>`;
        });

        // Types d'Assurance
        this.CONSTANTS.INSURANCE_TYPES.forEach(type => {
            insuranceSelect.innerHTML += `<option value="${type.id}">${type.label}</option>`;
        });
    },

    // Gestion des onglets
    switchTab: function(tabName) {
        this.currentTab = tabName;
        document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
        const tabElement = document.getElementById(`${tabName}-tab`);
        if (tabElement) {
            tabElement.classList.remove('hidden');
        }

        document.querySelectorAll('.tab-button').forEach(el => el.classList.remove('active'));
        const buttonElement = document.querySelector(`.tab-button[data-tab="${tabName}"]`);
        if (buttonElement) {
             buttonElement.classList.add('active');
        }
        
        // Actions spécifiques à l'onglet
        if (tabName === 'devis') {
            this.renderDevisClientSelect();
            // Réinitialise les résultats de simulation
            document.getElementById('pricing-results').innerHTML = document.getElementById('no-pricing-client').outerHTML;
        } else if (tabName === 'contrats') {
            this.renderContractList();
        } else if (tabName === 'dashboard') {
            this.updateAdvisorPerformance();
        }
    },

    // Récupère l'objet Stage par son ID
    getStage: function(id) {
        return this.CONSTANTS.QUALIFICATION_STAGES.find(s => s.id === id) || { id: 'prospect', label: 'Inconnu', color: 'bg-gray-300' };
    },

    // Récupère l'objet Type d'Assurance par son ID
    getInsuranceType: function(id) {
        return this.CONSTANTS.INSURANCE_TYPES.find(t => t.id === id) || { id: 'emprunteur', label: 'Emprunteur', riskLabel: 'Capital (€)' };
    },
    
    // Récupère l'objet Conseiller par son ID
    getAdvisor: function(id) {
        return this.CONSTANTS.ADVISORS.find(a => a.id === id) || { id: 'unknown', name: 'Non Attribué' };
    },

    // Génère un ID unique simple (pour mode démo)
    generateUniqueId: function() {
        return 'sad' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
    },

    // =======================================================
    // PERSISTANCE DES DONNÉES (FIREBASE / DEMO)
    // =======================================================

    // Charge les clients (mode Firebase)
    loadClients: function() {
        if (!this.db) {
            console.error("Firestore non initialisé.");
            return;
        }
        // Utilise onSnapshot pour une mise à jour en temps réel
        window.firebase.firestore.onSnapshot(window.firebase.firestore.collection(this.db, 'clients'), (snapshot) => {
            this.clients = [];
            snapshot.forEach(doc => {
                const data = doc.data();
                this.clients.push({ id: doc.id, ...data });
            });
            this.renderClientList();
            this.updateAdvisorPerformance(); // Mise à jour du dashboard après chargement
            // Si la modale est ouverte et qu'on modifie le client courant, on la rafraîchit
            if (this.currentClientId) {
                const updatedClient = this.clients.find(c => c.id === this.currentClientId);
                if (updatedClient) {
                    this.openClientModal(updatedClient);
                } else {
                    this.closeClientModal();
                }
            }
        }, (error) => {
            console.error("Erreur de chargement des clients Firestore:", error);
            this.showToast("Erreur de connexion aux données. Veuillez recharger.", 'error');
        });
    },

    // Sauvegarde un client (Ajout ou Mise à jour)
    saveClient: async function(event) {
        event.preventDefault();

        // Validation simple
        const name = document.getElementById('formClientName').value.trim();
        const status = document.getElementById('formClientStatus').value;
        const insuranceType = document.getElementById('formClientInsuranceType').value;
        const riskValue = document.getElementById('formClientRiskValue').value;
        const dob = document.getElementById('formClientDob').value;

        if (!name || !status || !insuranceType || !riskValue || !dob) {
            this.showToast("Veuillez remplir tous les champs obligatoires (*).", 'danger');
            return;
        }

        const clientData = {
            name: name,
            email: document.getElementById('formClientEmail').value,
            phone: document.getElementById('formClientPhone').value,
            status: status,
            insuranceType: insuranceType,
            riskValue: parseFloat(riskValue),
            dob: dob,
            advisorId: document.getElementById('formClientAdvisorId').value,
            advisorName: document.getElementById('formClientAdvisorName').textContent,
            lastUpdate: new Date().toISOString(),
            userId: this.userId // L'ID de l'utilisateur qui a créé/modifié
        };

        try {
            if (this.isDemoMode) {
                // Mode Démo: Mise à jour ou ajout local
                if (this.currentClientId) {
                    const index = this.clients.findIndex(c => c.id === this.currentClientId);
                    if (index !== -1) {
                        this.clients[index] = { ...this.clients[index], ...clientData };
                    }
                    this.showToast(`Fiche "${clientData.name}" mise à jour (Démo).`, 'success');
                } else {
                    const newId = this.generateUniqueId();
                    this.clients.push({ id: newId, creationDate: new Date().toISOString(), ...clientData });
                    this.showToast(`Nouvelle fiche "${clientData.name}" créée (Démo).`, 'success');
                }
                this.renderClientList();
                this.updateAdvisorPerformance();
            } else {
                // Mode Firebase: Mise à jour ou ajout
                const firestore = window.firebase.firestore; // Assure que les modules sont disponibles
                const { doc, collection, addDoc, setDoc, serverTimestamp } = window.firebase.firestore;

                if (this.currentClientId) {
                    // Mise à jour
                    const clientRef = doc(this.db, 'clients', this.currentClientId);
                    await setDoc(clientRef, { ...clientData, lastUpdate: serverTimestamp() }, { merge: true });
                    this.showToast(`Fiche "${clientData.name}" mise à jour.`, 'success');
                } else {
                    // Ajout
                    const clientsCollection = collection(this.db, 'clients');
                    const newClientRef = await addDoc(clientsCollection, {
                        ...clientData,
                        creationDate: serverTimestamp(),
                        lastUpdate: serverTimestamp(),
                    });
                    this.showToast(`Nouvelle fiche "${clientData.name}" créée.`, 'success');
                }
            }
            this.closeClientModal();
        } catch (e) {
            console.error("Erreur d'enregistrement du client:", e);
            this.showToast("Erreur: Échec de l'enregistrement de la fiche.", 'danger');
        }
    },

    // Supprime un client
    deleteClient: async function() {
        if (!this.currentClientId || !confirm("Êtes-vous sûr de vouloir supprimer cette fiche client ?")) {
            return;
        }

        try {
            const clientName = this.currentClientData.name;
            if (this.isDemoMode) {
                this.clients = this.clients.filter(c => c.id !== this.currentClientId);
                this.renderClientList();
                this.updateAdvisorPerformance();
                this.showToast(`Fiche "${clientName}" supprimée (Démo).`, 'warning');
            } else {
                const firestore = window.firebase.firestore;
                await firestore.deleteDoc(firestore.doc(this.db, 'clients', this.currentClientId));
                this.showToast(`Fiche "${clientName}" supprimée.`, 'warning');
            }
            this.closeClientModal();
        } catch (e) {
            console.error("Erreur de suppression:", e);
            this.showToast("Erreur: Échec de la suppression de la fiche.", 'danger');
        }
    },
    
    // Met à jour le statut du document/signature
    updateDocumentStatus: function(targetStatus) {
        if (!this.currentClientId) return;

        const currentClient = this.clients.find(c => c.id === this.currentClientId);
        if (!currentClient) return;

        // Logique de progression: s'assure qu'on ne régresse pas dans le tunnel de vente
        const currentStageIndex = this.CONSTANTS.QUALIFICATION_STAGES.findIndex(s => s.id === currentClient.status);
        const targetStageIndex = this.CONSTANTS.QUALIFICATION_STAGES.findIndex(s => s.id === targetStatus);

        if (targetStageIndex > currentStageIndex) {
            // Met à jour le statut et simule la sauvegarde
            currentClient.status = targetStatus;
            
            // Simule l'événement pour mettre à jour la modale (nécessaire en mode démo)
            document.getElementById('formClientStatus').value = targetStatus;
            
            // On sauvegarde le changement de statut
            this.saveClient(new Event('submit'));
            
            this.showToast(`Statut mis à jour à : ${this.getStage(targetStatus).label}`, 'success');
        } else {
            this.showToast(`Le statut est déjà à "${currentClient.status}" ou ne peut pas revenir en arrière.`, 'info');
        }
    },

    // =======================================================
    // RENDU DE L'UI
    // =======================================================

    // Rend la liste des clients dans l'onglet "Clients"
    renderClientList: function() {
        this.filterClients();
        this.renderDevisClientSelect(); // Met à jour le select de devis
        this.renderContractList(); // Met à jour l'onglet Contrats
    },

    // Filtre et affiche les clients
    filterClients: function() {
        const listContainer = document.getElementById('client-list');
        const search = document.getElementById('search-input').value.toLowerCase();
        const statusFilter = document.getElementById('filter-status').value;
        let html = '';
        let filteredClients = this.clients.sort((a, b) => b.lastUpdate - a.lastUpdate);

        filteredClients = filteredClients.filter(client => {
            const matchesSearch = client.name.toLowerCase().includes(search) || 
                                  client.insuranceType.toLowerCase().includes(search) ||
                                  client.id.toLowerCase().includes(search);
            const matchesStatus = !statusFilter || client.status === statusFilter;
            return matchesSearch && matchesStatus;
        });

        if (filteredClients.length === 0) {
            document.getElementById('no-clients').classList.remove('hidden');
        } else {
            document.getElementById('no-clients').classList.add('hidden');
        }

        filteredClients.forEach(client => {
            const stage = this.getStage(client.status);
            const insuranceType = this.getInsuranceType(client.insuranceType);
            const advisor = this.getAdvisor(client.advisorId);
            
            html += `
                <div class="bg-white p-6 rounded-xl shadow-lg border-l-4 ${stage.color.replace('bg-', 'border-')} hover:shadow-xl transition duration-150 cursor-pointer" onclick="App.openClientModal({id: '${client.id}'})">
                    <div class="flex justify-between items-start mb-3">
                        <span class="text-xs font-medium px-2 py-1 rounded-full text-white ${stage.color}">${stage.label}</span>
                        <p class="text-xs text-gray-400">ID: ${client.id.substring(0, 8)}</p>
                    </div>
                    <h3 class="text-xl font-bold text-gray-800 mb-1">${client.name}</h3>
                    <p class="text-sm text-gray-600 mb-4">${insuranceType.label}</p>
                    
                    <div class="text-sm space-y-2 border-t pt-3">
                        <p class="flex items-center text-gray-700">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-phone mr-2 text-sadassur-teal"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-13.3-13.3A19.79 19.79 0 0 1 .92 2.18 2 2 0 0 1 3.92 2h3a2 2 0 0 1 2 2.7l-1.04 2.16a7.5 7.5 0 0 0 4.28 4.28l2.16-1.04a2 2 0 0 1 2.7 2z"/></svg>
                            ${client.phone || 'N/A'}
                        </p>
                        <p class="flex items-center text-gray-700">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-user mr-2 text-sadassur-blue"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                            ${advisor.name}
                        </p>
                        <p class="text-xs text-gray-500 pt-2">Dernière maj: ${new Date(client.lastUpdate).toLocaleDateString('fr-FR')}</p>
                    </div>
                </div>
            `;
        });

        listContainer.innerHTML = html;
    },

    // Rend les options de sélection de client pour l'onglet Devis
    renderDevisClientSelect: function() {
        const select = document.getElementById('devis-client-select');
        let html = '<option value="">-- Choisir un client --</option>';

        // Ne montre que les prospects qualifiés ou en devis
        const relevantClients = this.clients.filter(c => ['qualifie', 'devis', 'actif'].includes(c.status));

        relevantClients.sort((a, b) => a.name.localeCompare(b.name));

        relevantClients.forEach(client => {
            const insuranceType = this.getInsuranceType(client.insuranceType);
            html += `<option value="${client.id}">${client.name} (${insuranceType.label})</option>`;
        });

        select.innerHTML = html;
        // Réinitialiser les résultats si la sélection actuelle n'est plus valide
        if (!select.value) {
            document.getElementById('pricing-results').innerHTML = document.getElementById('no-pricing-client').outerHTML;
        }
    },

    // Rend la liste des contrats (clients avec statut 'actif' ou 'signature')
    renderContractList: function() {
        const listContainer = document.getElementById('contract-list');
        let html = '';

        const contractClients = this.clients.filter(c => ['signature', 'actif'].includes(c.status))
            .sort((a, b) => b.lastUpdate - a.lastUpdate);

        if (contractClients.length === 0) {
            document.getElementById('no-contracts').classList.remove('hidden');
        } else {
            document.getElementById('no-contracts').classList.add('hidden');
        }

        contractClients.forEach(client => {
            const stage = this.getStage(client.status);
            const insuranceType = this.getInsuranceType(client.insuranceType);
            const advisor = this.getAdvisor(client.advisorId);
            const riskValue = client.riskValue ? client.riskValue.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 }) : 'N/A';

            html += `
                <div class="flex flex-col md:flex-row bg-white p-4 rounded-xl shadow-md border-l-4 ${stage.color.replace('bg-', 'border-')}" onclick="App.openClientModal({id: '${client.id}'})">
                    <div class="flex-1">
                        <h4 class="text-lg font-semibold text-gray-800">${client.name}</h4>
                        <p class="text-sm text-gray-600">${insuranceType.label} - Montant: ${riskValue}</p>
                    </div>
                    <div class="mt-2 md:mt-0 md:w-1/3 flex justify-between items-center">
                        <span class="text-xs font-medium px-3 py-1 rounded-full text-white ${stage.color}">${stage.label}</span>
                        <p class="text-sm text-gray-500">Conseiller: ${advisor.name.split(' ')[0]}</p>
                    </div>
                </div>
            `;
        });

        listContainer.innerHTML = html;
    },

    // Met à jour l'affichage de la performance des conseillers (Dashboard)
    updateAdvisorPerformance: function() {
        const stats = {};
        const global = { total: this.clients.length, actifs: 0, devis: 0, totalRisk: 0 };

        // Initialisation des stats
        this.CONSTANTS.ADVISORS.forEach(adv => {
            stats[adv.id] = { ...adv, count: 0, actifs: 0, totalRisk: 0, successRate: 0 };
        });

        // Calcul des stats
        this.clients.forEach(client => {
            const advisorStats = stats[client.advisorId] || stats['adv01']; // Par défaut au premier conseiller si non trouvé
            
            advisorStats.count++;
            global.totalRisk += client.riskValue || 0;

            if (client.status === 'actif') {
                advisorStats.actifs++;
                global.actifs++;
            }
            if (client.status === 'devis') {
                global.devis++;
            }

            // Calcul du taux de succès
            if (advisorStats.count > 0) {
                advisorStats.successRate = (advisorStats.actifs / advisorStats.count) * 100;
            }
            advisorStats.totalRisk += client.riskValue || 0;
        });

        // Rendu des stats globales
        const globalStatsHtml = `
            <div class="text-center">
                <p class="text-sm text-gray-500">Clients/Prospects</p>
                <p class="text-2xl font-bold text-sadassur-blue">${global.total}</p>
            </div>
            <div class="text-center">
                <p class="text-sm text-gray-500">Contrats Actifs</p>
                <p class="text-2xl font-bold text-sadassur-success">${global.actifs}</p>
            </div>
            <div class="text-center">
                <p class="text-sm text-gray-500">Devis en cours</p>
                <p class="text-2xl font-bold text-sadassur-warning">${global.devis}</p>
            </div>
            <div class="text-center col-span-2 md:col-span-1">
                <p class="text-sm text-gray-500">Capital Assuré Total</p>
                <p class="text-2xl font-bold text-sadassur-teal">${global.totalRisk.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 })}</p>
            </div>
        `;
        document.getElementById('global-stats').innerHTML = globalStatsHtml;

        // Rendu de la performance par conseiller
        const advisorListContainer = document.getElementById('advisor-performance-list');
        let advisorHtml = '';

        // Tri par taux de succès décroissant
        const sortedAdvisors = Object.values(stats).sort((a, b) => b.successRate - a.successRate);

        sortedAdvisors.forEach(adv => {
            if (adv.count > 0) {
                advisorHtml += `
                    <div class="bg-white p-4 rounded-xl shadow-md border-t-4 border-sadassur-blue">
                        <h4 class="text-lg font-bold text-gray-800">${adv.name}</h4>
                        <p class="text-sm text-gray-500 mb-3">${adv.role}</p>
                        
                        <div class="space-y-2 text-sm">
                            <p class="flex justify-between">
                                <span>Portefeuille:</span>
                                <span class="font-semibold">${adv.count} fiches</span>
                            </p>
                            <p class="flex justify-between text-sadassur-success">
                                <span>Contrats Actifs:</span>
                                <span class="font-bold">${adv.actifs}</span>
                            </p>
                            <p class="flex justify-between text-sadassur-teal font-bold">
                                <span>Taux de Succès:</span>
                                <span>${adv.successRate.toFixed(1)}%</span>
                            </p>
                        </div>
                    </div>
                `;
            }
        });

        if (advisorHtml === '') {
            advisorHtml = '<p class="col-span-full text-center text-gray-500 p-8 bg-white rounded-xl shadow-md">Aucune donnée de performance à afficher.</p>';
        }

        advisorListContainer.innerHTML = advisorHtml;
    },

    // Simulation de tarification (Onglet Devis)
    simulatePricing: function() {
        const clientId = document.getElementById('devis-client-select').value;
        const resultsContainer = document.getElementById('pricing-results');

        if (!clientId) {
            resultsContainer.innerHTML = document.getElementById('no-pricing-client').outerHTML;
            return;
        }

        const client = this.clients.find(c => c.id === clientId);
        if (!client) return;

        // 1. Calcul du Score de Risque (Simulation basée sur l'âge et la valeur du risque)
        const age = this.calculateAge(client.dob);
        const insuranceType = this.getInsuranceType(client.insuranceType);
        const riskValue = client.riskValue || 10000;
        
        let baseRate = 0.003; // Taux de base 0.3%
        if (client.insuranceType === 'auto') baseRate = 0.015;
        if (client.insuranceType === 'sante') baseRate = 0.05;

        // Ajustement du taux par l'âge (plus vieux = plus cher)
        const ageFactor = 1 + ((age - 18) / 80) * 0.5; // Augmentation de 50% entre 18 et 98 ans
        let basePrice = riskValue * baseRate * ageFactor;
        
        // Sante : le niveau de garantie est le facteur de risque
        if (client.insuranceType === 'sante') {
            basePrice = basePrice * (riskValue / 5); // Multiplie par le niveau de garantie (1 à 5)
        }

        resultsContainer.innerHTML = `
            <div class="bg-white p-6 rounded-xl shadow-lg border-l-4 border-sadassur-teal">
                <h3 class="text-2xl font-bold text-sadassur-teal mb-3">Simulation pour ${client.name}</h3>
                <p class="text-sm text-gray-600 mb-4">Type: ${insuranceType.label} | Âge: ${age} ans | ${insuranceType.riskLabel}: ${riskValue.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 })}</p>
                <h4 class="text-xl font-semibold border-b pb-2 mb-4 text-gray-800">Propositions des Compagnies Partenaires (Annuel)</h4>
                <div id="pricing-offers" class="space-y-3">
                    </div>
                <div class="mt-6 p-3 bg-sadassur-light rounded-lg">
                    <button onclick="App.updateClientStatusFromDevis('${clientId}')" class="w-full text-center py-2 bg-sadassur-blue text-white rounded-lg hover:bg-sadassur-teal transition">
                        Enregistrer la meilleure offre et passer au statut "Devis en Cours"
                    </button>
                </div>
            </div>
        `;
        
        // 2. Génération des offres
        const offersHtml = this.CONSTANTS.COMPANIES.map(company => {
            const minPrice = basePrice * company.minPriceFactor;
            const maxPrice = basePrice * company.maxPriceFactor;
            
            // Prix aléatoire entre min et max
            const finalPrice = Math.round(minPrice + Math.random() * (maxPrice - minPrice));
            
            // Couleurs de performance
            let color = 'bg-gray-200';
            if (finalPrice < basePrice * 0.95) color = 'bg-sadassur-success text-white';
            else if (finalPrice > basePrice * 1.1) color = 'bg-sadassur-danger text-white';

            return `
                <div class="flex justify-between items-center p-3 border rounded-lg hover:shadow-sm">
                    <span class="font-medium text-gray-700">${company.name}</span>
                    <span class="text-lg font-bold px-3 py-1 rounded-full ${color}">
                        ${finalPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 })}
                    </span>
                </div>
            `;
        }).join('');

        document.getElementById('pricing-offers').innerHTML = offersHtml;
    },

    // Action pour enregistrer l'étape de devis
    updateClientStatusFromDevis: function(clientId) {
        const client = this.clients.find(c => c.id === clientId);
        if (client && client.status !== 'actif' && client.status !== 'signature' && client.status !== 'refuse') {
             client.status = 'devis';
             if (this.isDemoMode) {
                 this.saveClient(new Event('submit')); // Simule la sauvegarde
                 this.renderClientList();
             } else {
                 // En mode Firebase, utilisez la fonction setDoc pour mettre à jour le statut
                 this.saveClient(new Event('submit')); 
             }
             this.showToast(`Fiche ${client.name} passée au statut "Devis en Cours".`, 'info');
        } else if (client.status === 'actif') {
            this.showToast("Ce client a déjà un contrat actif.", 'info');
        } else if (client.status === 'refuse') {
            this.showToast("Ce client a été marqué comme refusé/abandonné. Créez un nouveau prospect.", 'danger');
        }
    },

    // =======================================================
    // GESTION DE LA MODALE
    // =======================================================
    
    // Ouvre la modale pour un nouvel ajout ou une modification
    openClientModal: function(client) {
        const modal = document.getElementById('client-modal');
        const form = document.getElementById('client-form');
        const title = document.getElementById('modal-title');
        const deleteBtn = document.getElementById('delete-client-btn');
        const advisorDisplay = document.getElementById('advisor-display');
        const documentsSection = document.getElementById('documents-section');

        form.reset();
        this.currentClientId = null;
        this.currentClientData = {};
        
        // Affichage initial de l'attribution du conseiller (aléatoire pour un nouveau, existant pour modif)
        const randomAdvisor = this.CONSTANTS.ADVISORS[Math.floor(Math.random() * this.CONSTANTS.ADVISORS.length)];
        document.getElementById('formClientAdvisorId').value = randomAdvisor.id;
        document.getElementById('formClientAdvisorName').textContent = randomAdvisor.name;

        if (client && client.id) {
            this.currentClientData = this.clients.find(c => c.id === client.id);
            if (!this.currentClientData) return;

            this.currentClientId = client.id;
            title.textContent = `Modifier Fiche: ${this.currentClientData.name}`;
            deleteBtn.classList.remove('hidden');
            documentsSection.classList.remove('hidden'); // Afficher la section documents en modification

            // Remplissage du formulaire
            document.getElementById('formClientName').value = this.currentClientData.name || '';
            document.getElementById('formClientEmail').value = this.currentClientData.email || '';
            document.getElementById('formClientPhone').value = this.currentClientData.phone || '';
            document.getElementById('formClientStatus').value = this.currentClientData.status || 'prospect';
            document.getElementById('formClientInsuranceType').value = this.currentClientData.insuranceType || 'emprunteur';
            document.getElementById('formClientRiskValue').value = this.currentClientData.riskValue || '';
            document.getElementById('risk-value-label').textContent = this.getInsuranceType(this.currentClientData.insuranceType).riskLabel;

            // Date de naissance (split)
            if (this.currentClientData.dob) {
                const [year, month, day] = this.currentClientData.dob.split('-');
                document.getElementById('formDobYear').value = year;
                document.getElementById('formDobMonth').value = month;
                document.getElementById('formDobDay').value = day;
            }
            document.getElementById('formClientDob').value = this.currentClientData.dob || ''; // Le champ caché

            // Attribution du conseiller
            const adv = this.getAdvisor(this.currentClientData.advisorId);
            document.getElementById('formClientAdvisorId').value = adv.id;
            document.getElementById('formClientAdvisorName').textContent = adv.name;

        } else {
            // Nouveau client
            title.textContent = "Nouvelle Fiche Client";
            deleteBtn.classList.add('hidden');
            documentsSection.classList.add('hidden'); // Cacher la section documents en création
            document.getElementById('formClientStatus').value = 'prospect';
            document.getElementById('formClientInsuranceType').value = 'emprunteur';
            document.getElementById('risk-value-label').textContent = this.getInsuranceType('emprunteur').riskLabel;
        }

        modal.classList.remove('hidden');
    },

    // Ferme la modale
    closeClientModal: function() {
        document.getElementById('client-modal').classList.add('hidden');
        this.currentClientId = null;
        this.currentClientData = {};
    },

    // Gère le changement d'entrée dans le formulaire (pour mise à jour en temps réel des data)
    handleFormInputChange: function(event) {
        const fieldName = event.target.name;
        const value = event.target.value;

        if (fieldName === 'insuranceType') {
            document.getElementById('risk-value-label').textContent = this.getInsuranceType(value).riskLabel;
        }

        // Met à jour la donnée courante pour la sauvegarde
        this.currentClientData[fieldName] = value;
    },

    // Gère la construction de la date de naissance à partir des trois selects
    handleDobChange: function() {
        const day = document.getElementById('formDobDay').value;
        const month = document.getElementById('formDobMonth').value;
        const year = document.getElementById('formDobYear').value;
        const dobInput = document.getElementById('formClientDob');

        if (day && month && year) {
            dobInput.value = `${year}-${month}-${day}`;
            this.currentClientData.dob = dobInput.value;
        } else {
            dobInput.value = '';
            this.currentClientData.dob = '';
        }

        // On pourrait ajouter ici une validation de date si nécessaire
    },

    // =======================================================
    // UTILITAIRES
    // =======================================================

    // Calcule l'âge à partir d'une date de naissance (format YYYY-MM-DD)
    calculateAge: function(dobString) {
        if (!dobString) return 'N/A';
        const today = new Date();
        const birthDate = new Date(dobString);
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDifference = today.getMonth() - birthDate.getMonth();
        if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }
        return age;
    },

    // Affiche une notification toast
    showToast: function(message, type = 'info', duration = 4000) {
        const container = document.getElementById('toast-container');
        const id = 'toast-' + Date.now();
        
        let color, icon;
        switch (type) {
            case 'success':
                color = 'bg-sadassur-success';
                icon = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check-circle"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>';
                break;
            case 'warning':
                color = 'bg-sadassur-warning';
                icon = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-alert-triangle"><path d="m21.73 18-9-15.57L3.27 18Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>';
                break;
            case 'danger':
            case 'error':
                color = 'bg-sadassur-danger';
                icon = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-x-octagon"><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/></svg>';
                break;
            case 'info':
            default:
                color = 'bg-sadassur-blue';
                icon = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-info"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';
                break;
        }

        const toastHtml = `
            <div id="${id}" class="flex items-center p-4 rounded-lg shadow-xl text-white ${color} transition-opacity duration-300 ease-in-out" role="alert" style="opacity:0;">
                ${icon}
                <div class="ml-3 text-sm font-medium">
                    ${message}
                </div>
                <button type="button" onclick="document.getElementById('${id}').remove()" class="ml-auto -mx-1.5 -my-1.5 rounded-lg p-1.5 inline-flex h-8 w-8 transition hover:bg-opacity-80">
                    <span class="sr-only">Fermer</span>
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
            </div>
        `;

        container.insertAdjacentHTML('beforeend', toastHtml);
        
        // Affichage avec transition
        setTimeout(() => {
            document.getElementById(id).style.opacity = 1;
        }, 10);

        // Disparition automatique
        setTimeout(() => {
            const toast = document.getElementById(id);
            if (toast) {
                toast.style.opacity = 0;
                setTimeout(() => toast.remove(), 300);
            }
        }, duration);
    },

    // =======================================================
    // DONNÉES DE DÉMO (Pour exécution locale sans Firebase)
    // =======================================================

    getInitialDemoClients: function() {
        const advisors = this.CONSTANTS.ADVISORS;
        const demoClients = [
            { id: 'sad001', name: 'Alain Dupont', email: 'alain@ex.com', phone: '0612345678', status: 'actif', insuranceType: 'emprunteur', riskValue: 250000, dob: '1985-04-15', advisorId: advisors[0].id, advisorName: advisors[0].name, creationDate: new Date('2024-01-10').toISOString(), lastUpdate: new Date('2024-03-20').toISOString() },
            { id: 'sad002', name: 'Sophie Martin', email: 'sophie@ex.com', phone: '0712345679', status: 'devis', insuranceType: 'auto', riskValue: 35000, dob: '1992-11-01', advisorId: advisors[1].id, advisorName: advisors[1].name, creationDate: new Date('2024-02-05').toISOString(), lastUpdate: new Date('2024-04-10').toISOString() },
            { id: 'sad003', name: 'Marc Petit', email: 'marc@ex.com', phone: '0123456780', status: 'qualifie', insuranceType: 'sante', riskValue: 3, dob: '1968-07-22', advisorId: advisors[2].id, advisorName: advisors[2].name, creationDate: new Date('2024-03-01').toISOString(), lastUpdate: new Date('2024-03-01').toISOString() },
            { id: 'sad004', name: 'Chloé Dubois', email: 'chloe@ex.com', phone: '0432109876', status: 'prospect', insuranceType: 'habitation', riskValue: 450000, dob: '2001-02-28', advisorId: advisors[3].id, advisorName: advisors[3].name, creationDate: new Date('2024-04-15').toISOString(), lastUpdate: new Date('2024-04-15').toISOString() },
            { id: 'sad005', name: 'Victor Lopez', email: 'victor@ex.com', phone: '0654321098', status: 'actif', insuranceType: 'prevoyance', riskValue: 2000, dob: '1979-05-30', advisorId: advisors[0].id, advisorName: advisors[0].name, creationDate: new Date('2023-12-01').toISOString(), lastUpdate: new Date('2024-01-25').toISOString() },
            { id: 'sad006', name: 'Emma Gérard', email: 'emma@ex.com', phone: '0699887766', status: 'signature', insuranceType: 'emprunteur', riskValue: 120000, dob: '1995-10-10', advisorId: advisors[4].id, advisorName: advisors[4].name, creationDate: new Date('2024-04-01').toISOString(), lastUpdate: new Date('2024-04-18').toISOString() },
            { id: 'sad007', name: 'Théo Garcia', email: 'theo@ex.com', phone: '0677665544', status: 'refuse', insuranceType: 'auto', riskValue: 15000, dob: '1988-08-08', advisorId: advisors[5].id, advisorName: advisors[5].name, creationDate: new Date('2024-01-20').toISOString(), lastUpdate: new Date('2024-02-15').toISOString() }
        ];

        // Ajoutez 5 clients supplémentaires avec des attributs aléatoires
        for (let i = 8; i <= 15; i++) {
            const advisor = advisors[i % advisors.length];
            const status = this.CONSTANTS.QUALIFICATION_STAGES[Math.floor(Math.random() * this.CONSTANTS.QUALIFICATION_STAGES.length)].id;
            const type = this.CONSTANTS.INSURANCE_TYPES[Math.floor(Math.random() * this.CONSTANTS.INSURANCE_TYPES.length)];
            const risk = type.id === 'sante' ? Math.floor(Math.random() * 5) + 1 : Math.floor(Math.random() * 300000) + 10000;
            const year = 1950 + Math.floor(Math.random() * 50);

            demoClients.push({
                id: `sad${i.toString().padStart(3, '0')}`,
                name: `Client Démo ${i}`,
                email: `demo${i}@ex.com`,
                phone: `06${Math.floor(Math.random() * 90000000) + 10000000}`,
                status: status,
                insuranceType: type.id,
                riskValue: risk,
                dob: `${year}-${String(Math.floor(Math.random() * 12) + 1).padStart(2, '0')}-${String(Math.floor(Math.random() * 28) + 1).padStart(2, '0')}`,
                advisorId: advisor.id,
                advisorName: advisor.name,
                creationDate: new Date().toISOString(),
                lastUpdate: new Date().toISOString()
            });
        }
        return demoClients;
    }
};
