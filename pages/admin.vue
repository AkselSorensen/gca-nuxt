<template>
  <div class="admin-page">
    <aside class="admin-sidebar">
      <div class="sidebar-brand">
        <NuxtLink to="/" class="brand-icon" aria-label="Retour au site">G</NuxtLink>
        <h1>Dashboard</h1>
        <span class="badge">Admin</span>
      </div>
      <nav class="sidebar-nav">
        <button v-for="t in tabs" :key="t.id" class="nav-btn" :class="{ active: activeTab === t.id }" @click="activeTab = t.id">
          <span v-html="t.icon"></span>
          {{ t.label }}
        </button>
      </nav>
      <div class="sidebar-footer">
        <div class="side-status"><i :class="{ off: maintenanceForm.enabled }"></i>{{ maintenanceForm.enabled ? 'Maintenance activée' : 'Site en ligne' }}</div>
        <NuxtLink to="/" class="back-link">Retour au site</NuxtLink>
        <button @click="logout" class="btn-logout">Déconnexion</button>
      </div>
    </aside>
    <main class="admin-main">

      <!-- ==================== PRODUITS ==================== -->
      <div v-if="activeTab === 'products'" class="tab-content">
        <div class="tab-header">
          <h2>Produits</h2>
          <div class="tab-header-actions">
            <label class="prod-filter-toggle">
              <input type="checkbox" v-model="showHiddenProducts" />
              <span>Voir les masqués ({{ hiddenProductsCount }})</span>
            </label>
            <button class="btn-primary" @click="openProductForm">+ Ajouter un produit</button>
          </div>
        </div>
        <div class="table-wrap">
          <table v-if="visibleProducts.length" class="admin-table">
            <thead><tr><th>Image</th><th>Titre</th><th>Catégorie</th><th>Prix</th><th>Comm.</th><th>Ventes</th><th>Actions</th></tr></thead>
            <tbody>
              <tr v-for="p in visibleProducts" :key="p.id">
                <td><img :src="p.thumbnail || p.media?.[0]?.thumbnail || p.media?.[0]?.url || ''" class="thumb" /></td>
                <td><strong>{{ p.title }}</strong> <span v-if="p.is_hidden" class="badge-hidden">Masqué</span></td>
                <td><span class="badge-cat">{{ p.category || p.categoryName || '-' }}</span></td>
                <td class="price-cell">{{ Number(p.price).toFixed(2) }}€</td>
                <td>
                  <span class="badge-comm" :class="{ 'is-default': p.commission_percent === null || p.commission_percent === undefined }">
                    {{ p.commission_percent === null || p.commission_percent === undefined ? defaultCommission + ' %' : Number(p.commission_percent) + ' %' }}
                  </span>
                </td>
                <td>{{ p.sales || 0 }}</td>
                <td class="actions">
                  <a v-if="!p.is_hidden" class="btn-action" :href="'/product/' + p.slug" target="_blank" rel="noopener" title="Voir dans la marketplace">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                  </a>
                  <button class="btn-action" title="Modifier" @click="editProduct(p)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
                  <button class="btn-action danger" v-if="!p.is_hidden" title="Retirer du catalogue (masquer)" @click="deleteProduct(p.id)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
                  <button v-else class="btn-action danger btn-forever" title="Supprimer définitivement" aria-label="Supprimer définitivement" @click="deleteProductForever(p)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="14" y2="15"/><line x1="14" y1="11" x2="10" y2="15"/></svg></button>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else class="empty-tab">{{ showHiddenProducts ? 'Aucun produit masqué.' : 'Aucun produit. Cliquez sur « + Ajouter un produit ».' }}</div>
        </div>
      </div>

      <!-- ==================== UTILISATEURS ==================== -->
      <div v-if="activeTab === 'users'" class="tab-content">
        <div class="tab-header">
          <h2>Utilisateurs</h2>
          <div class="tab-actions">
            <input v-model="userSearch" type="text" class="user-search" placeholder="Rechercher (nom, email)…" />
            <select v-model="userRoleFilter" class="rev-filter">
              <option value="all">Tous les rôles</option>
              <option value="seller">Vendeurs</option>
              <option value="customer">Clients</option>
              <option value="admin">Admins</option>
            </select>
          </div>
        </div>
        <div class="table-wrap">
          <table v-if="filteredUsers.length" class="admin-table">
            <thead><tr><th>ID</th><th>Nom</th><th>Email</th><th>Rôle</th><th>Date</th><th>Actions</th></tr></thead>
            <tbody>
              <tr v-for="u in filteredUsers" :key="u.id" class="clickable-row" @click="openUser(u)">
                <td>{{ u.id }}</td>
                <td><strong>{{ u.displayName || u.username }}</strong></td>
                <td>{{ u.email }}</td>
                <td><span class="role-badge" :class="u.role">{{ u.role }}</span><span v-if="u.isBanned" class="role-badge banned">Banni</span></td>
                <td>{{ u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '-' }}</td>
                <td class="actions" @click.stop>
                  <button v-if="u.role === 'seller'" type="button" class="btn-action danger" title="Révoquer le rôle vendeur" @click="revokeSeller(u)">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8a6 6 0 0 0-9.33-5"/><path d="M6 8a6 6 0 0 0 9.33 5"/><line x1="3" y1="3" x2="21" y2="21"/></svg>
                  </button>
                  <span v-else class="muted">-</span>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else class="empty-tab">{{ users.length ? 'Aucun utilisateur ne correspond au filtre.' : 'Aucun utilisateur.' }}</div>
        </div>
      </div>

      <!-- ==================== MISE EN AVANT ==================== -->
      <div v-if="activeTab === 'featured'" class="tab-content">
        <div class="tab-header"><h2>Mise en avant</h2></div>
        <p class="tab-desc">Gérez les bannières affichées sur la page d'accueil, photos uniquement, sans texte ni produit</p>
        
        <div class="featured-groups">
          <!-- Collaborateur -->
          <div class="group-card">
            <div class="group-header"><h3>Collaborateur</h3></div>
            <div class="group-grid">
              <div v-for="(item, i) in featuredCollab" :key="i" class="fitem">
                <div class="fpreview" v-if="item.image"><img :src="item.image" alt="" /></div>
                <div class="fnopreview" v-else><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg><span>Ajouter une image</span></div>
                <div class="fname">{{ item.name || 'Sans nom' }}</div>
                <button class="fremove" @click="removeFeat('collab', i)"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
              </div>
              <div class="fadd" @click="addFeat('collab')">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                <span>Ajouter</span>
              </div>
            </div>
          </div>

          <!-- Communauté -->
          <div class="group-card">
            <div class="group-header"><h3>Communauté</h3></div>
            <div class="group-grid">
              <div v-for="(item, i) in featuredComm" :key="i" class="fitem">
                <div class="fpreview" v-if="item.image"><img :src="item.image" alt="" /></div>
                <div class="fnopreview" v-else><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg><span>Ajouter une image</span></div>
                <div class="fname">{{ item.name || 'Sans nom' }}</div>
                <button class="fremove" @click="removeFeat('comm', i)"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
              </div>
              <div class="fadd" @click="addFeat('comm')">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                <span>Ajouter</span>
              </div>
            </div>
          </div>
        </div>

        <button class="btn-primary" :disabled="savingFeatured" @click="saveFeatured">
          <span v-if="savingFeatured" class="spinner"></span>
          {{ savingFeatured ? 'Enregistrement…' : 'Enregistrer la mise en avant' }}
        </button>
      </div>

      <!-- ==================== AMBASSADEURS ==================== -->
      <div v-if="activeTab === 'ambassadors'" class="tab-content">
        <div class="tab-header">
          <h2>Ambassadeurs</h2>
          <div class="tab-actions">
            <button class="admin-btn" @click="showAmbForm = true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Nouveau code
            </button>
          </div>
        </div>
        <p class="tab-desc">Codes promo associés à des ambassadeurs pour le suivi des recommandations</p>
        <div v-if="ambLoading" class="loading">Chargement…</div>
        <div v-else class="table-wrap">
        <table class="admin-table">
          <thead><tr><th>Code</th><th>Remise</th><th>Ambassadeur</th><th>Contact</th><th>Utilisations</th><th>Points</th></tr></thead>
          <tbody>
            <tr v-for="c in ambCodes" :key="c.id">
              <td><strong class="mono">{{ c.code }}</strong></td>
              <td>{{ (c.discountType || c.discount_type) === 'percent' ? (c.discountValue ?? c.discount_value) + ' %' : (c.discountValue ?? c.discount_value) + ' €' }}</td>
              <td>{{ c.ambassadorName || c.ambassador_name || '-' }}</td>
              <td>{{ c.ambassadorContact || c.ambassador_contact || '-' }}</td>
              <td>{{ (c.maxRedemptions ?? c.max_uses) ? (c.redeemedCount ?? c.redemption_count ?? 0) + ' / ' + (c.maxRedemptions ?? c.max_uses) : (c.redeemedCount ?? c.redemption_count ?? 0) }}</td>
              <td>{{ c.pointsBalance ?? c.points_balance ?? 0 }}</td>
            </tr>
          </tbody>
        </table>
        </div>
      </div>

      <!-- Demandes Vendeurs -->
      <div v-if="activeTab === 'sellers'" class="tab-content">
        <div class="tab-header">
          <h2>{{ sellerView === 'history' ? 'Historique des vendeurs' : 'Demandes vendeurs' }}</h2>
          <div class="tab-actions">
            <div class="seg-switch" role="tablist">
              <button type="button" :class="{ on: sellerView === 'pending' }" @click="sellerView = 'pending'">En attente<span v-if="sellerRequests.length" class="seg-count">{{ sellerRequests.length }}</span></button>
              <button type="button" :class="{ on: sellerView === 'history' }" @click="openSellerHistory">Historique</button>
            </div>
            <button class="admin-btn-icon" @click="sellerView === 'history' ? loadSellerHistory() : loadSellerRequests()" title="Rafraîchir">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
            </button>
          </div>
        </div>
        <div v-if="sellerView === 'history'">
          <div class="hist-toolbar">
            <input v-model="historySearch" class="hist-search" placeholder="Rechercher (nom, email, boutique, Discord)…" />
            <div class="hist-filters">
              <button v-for="f in historyFilters" :key="f.id" type="button" :class="{ on: historyFilter === f.id }" @click="historyFilter = f.id as any">{{ f.label }} <span>{{ f.count }}</span></button>
            </div>
          </div>
          <div class="table-wrap">
            <table v-if="filteredHistory.length" class="admin-table">
              <thead><tr><th>Vendeur</th><th>Boutique</th><th>Discord</th><th>Demande</th><th>Statut</th><th>Contrat vendeur</th><th>Décision</th></tr></thead>
              <tbody>
                <tr v-for="h in filteredHistory" :key="h.id">
                  <td><strong>{{ h.displayName || h.email }}</strong><br /><small class="hist-sub">{{ h.email }}</small></td>
                  <td>{{ h.shopName || '-' }}</td>
                  <td>{{ h.discordTag || '-' }}</td>
                  <td>{{ fmtDateTime(h.requestedAt) }}</td>
                  <td><span class="hist-badge" :class="h.status">{{ h.status === 'approved' ? 'Accepté' : h.status === 'refused' ? 'Refusé' : 'En attente' }}</span></td>
                  <td>
                    <template v-if="h.termsAccepted">
                      <span class="hist-badge approved">✓ Accepté</span><br />
                      <small class="hist-sub" :title="h.userAgent || ''">{{ fmtDateTime(h.termsAcceptedAt) }}<template v-if="h.ip"> · IP {{ h.ip }}</template><template v-if="h.source === 'register'"> · à l'inscription</template></small>
                    </template>
                    <span v-else-if="h.source === 'import'" class="hist-badge none" title="Ce vendeur existait avant la mise en place de l'historique : la preuve n'a pas été conservée">Non enregistré (ancien)</span>
                    <span v-else class="hist-badge refused">Non accepté</span>
                  </td>
                  <td><template v-if="h.decidedAt">{{ fmtDateTime(h.decidedAt) }}<br /><small class="hist-sub">par {{ h.decidedBy || '-' }}</small></template><template v-else>-</template></td>
                </tr>
              </tbody>
            </table>
            <div v-else class="empty-tab">{{ historyLoading ? 'Chargement…' : 'Aucune demande dans cet historique.' }}</div>
          </div>
        </div>
        <div v-if="sellerView === 'pending'" class="table-wrap">
          <table v-if="sellerRequests.length" class="admin-table">
            <thead><tr><th>Email</th><th>Boutique</th><th>Description</th><th>Discord</th><th>Date</th><th>Actions</th></tr></thead>
            <tbody>
              <tr v-for="r in sellerRequests" :key="r.id" class="clickable-row" @click="openSellerModal(r)">
                <td><strong>{{ r.displayName || r.email }}</strong></td>
                <td>{{ r.shopName || '-' }}</td>
                <td><span class="desc-preview" :title="r.sellerDescription">{{ r.sellerDescription?.substring(0, 60) || '-' }}{{ r.sellerDescription?.length > 60 ? '…' : '' }}</span></td>
                <td>{{ r.discordTag || '-' }}</td>
                <td>{{ new Date(r.createdAt).toLocaleDateString('fr-FR') }}</td>
                <td class="actions" @click.stop>
                  <button class="btn-action" title="Approuver" @click="approveSeller(r.id)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6ee7b7" stroke-width="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg></button>
                  <button class="btn-action danger" title="Refuser" @click="rejectSeller(r.id)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else class="empty-tab">Aucune demande en attente.</div>
        </div>
      </div>

      <!-- ==================== TAGS ==================== -->
      <div v-if="activeTab === 'tags'" class="tab-content">
        <div class="tab-header">
          <h2>Tags</h2>
          <div class="tab-actions">
            <input v-model="newTagName" placeholder="Nouveau tag…" class="tag-add-input" @keyup.enter="addTag" />
            <button class="btn-primary" @click="addTag">+ Ajouter</button>
          </div>
        </div>
        <div class="table-wrap">
          <table v-if="tagList.length" class="admin-table">
            <thead><tr><th>Nom</th><th>Actions</th></tr></thead>
            <tbody>
              <tr v-for="tg in tagList" :key="tg.id">
                <td>
                  <template v-if="editingTagId === tg.id">
                    <input v-model="editTagName" class="tag-add-input" style="max-width:220px" @keyup.enter="saveTagRename(tg)" @keyup.esc="editingTagId = null" />
                  </template>
                  <template v-else><span class="tag-badge">#{{ tg.name }}</span></template>
                </td>
                <td class="actions">
                  <button class="btn-action" title="Renommer" @click="startTagRename(tg)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
                  <button class="btn-action danger" title="Supprimer" @click="deleteTag(tg)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else class="empty-tab">Aucun tag. Créez votre premier tag.</div>
        </div>
      </div>

      <!-- ==================== CATÉGORIES ==================== -->
      <div v-if="activeTab === 'categories'" class="tab-content">
        <div class="tab-header">
          <h2>Catégories</h2>
          <div class="tab-actions">
            <button class="btn-primary" @click="openCatModal">+ Créer une catégorie</button>
          </div>
        </div>
        <div class="table-wrap">
          <table v-if="categoryList.length" class="admin-table">
            <thead><tr><th>Nom</th><th>Lien</th><th>Description</th><th>Actions</th></tr></thead>
            <tbody>
              <tr v-for="c in categoryList" :key="c.id">
                <td><span class="tag-badge">{{ c.name }}</span></td>
                <td><code style="font-size:.8rem;color:var(--text-muted)">{{ c.slug }}</code></td>
                <td style="color:var(--text-secondary);font-size:.82rem">{{ c.description || '-' }}</td>
                <td class="actions">
                  <button class="btn-action" title="Modifier" @click="openCatEdit(c)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
                  <button class="btn-action danger" title="Supprimer" @click="deleteCategory(c)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else-if="categoryError" class="empty-tab">Impossible de charger les catégories : {{ categoryError }}. <button class="btn-ghost" @click="loadCategories">Réessayer</button></div>
          <div v-else class="empty-tab">Aucune catégorie. Cliquez sur « Créer une catégorie » pour commencer (ex. HUD, Mapping, Particles…).</div>
        </div>
      </div>

      <!-- Modal catégorie -->
      <Teleport to="body">
        <Transition name="drop">
          <div v-if="showCatModal" class="modal-overlay">
            <div class="form-modal" style="max-width:460px">
              <div class="modal-header">
                <h3>{{ catEditingId ? 'Modifier la catégorie' : 'Nouvelle catégorie' }}</h3>
                <button class="modal-close" @click="showCatModal = false"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
              </div>
              <div class="modal-body">
                <div class="field"><label>Nom de la catégorie</label><input v-model="catForm.name" type="text" placeholder="ex. HUD, Mapping, Particles…" @keyup.enter="submitCategory" /></div>
                <div class="field"><label>Description courte</label><input v-model="catForm.description" type="text" placeholder="ex. Interfaces et HUD pour vos serveurs" @keyup.enter="submitCategory" /></div>
                <div class="field"><label>Lien (optionnel)</label><input v-model="catForm.slug" type="text" placeholder="ex. hud - laissé vide, il est généré automatiquement" @keyup.enter="submitCategory" /></div>
              </div>
              <div class="modal-actions">
                <button class="btn-ghost" @click="showCatModal = false">Annuler</button>
                <button class="btn-primary" :disabled="catSaving" @click="submitCategory">{{ catEditingId ? 'Enregistrer' : 'Créer la catégorie' }}</button>
              </div>
            </div>
          </div>
        </Transition>
      </Teleport>

      <!-- ==================== REVENUS ==================== -->
      <div v-if="activeTab === 'revenue'" class="tab-content">
        <div class="tab-header">
          <h2>Revenus</h2>
          <div class="tab-actions">
            <button class="admin-btn-icon" @click="loadRevenue" title="Rafraîchir">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
            </button>
          </div>
        </div>

        <div v-if="revenueLoading" class="rev-loading">Chargement des revenus…</div>

        <template v-else-if="revenue">
          <!-- Indicateurs d'une période (mois ou année), commandes complétées uniquement -->
          <section class="month-stats-wrap" aria-label="Indicateurs financiers">
            <div class="stats-period">
              <h3 class="stats-title">Indicateurs de {{ periodLabel }}</h3>
              <div class="stats-controls">
                <label class="inv-date"><span>Mois</span>
                  <select v-model.number="statsMonth" aria-label="Mois des indicateurs">
                    <option :value="0">Toute l'année</option>
                    <option v-for="(m, i) in monthNames" :key="m" :value="i + 1">{{ m }}</option>
                  </select>
                </label>
                <label class="inv-date"><span>Année</span>
                  <select v-model.number="statsYear" aria-label="Année des indicateurs">
                    <option v-for="y in statsYears" :key="y" :value="y">{{ y }}</option>
                  </select>
                </label>
                <button v-if="!isCurrentPeriod" type="button" class="inv-chip" @click="resetStatsPeriod">Mois en cours</button>
              </div>
            </div>
            <div class="month-stats" :class="{ loading: statsLoading }">
              <div class="month-stat">
                <span class="rev-card-label">Argent brut généré</span>
                <strong class="rev-card-val">{{ fmtMoney(periodStats?.gross) }}</strong>
                <span class="rev-card-sub">{{ periodStats?.count || 0 }} vente{{ (periodStats?.count || 0) > 1 ? 's' : '' }}</span>
              </div>
              <div class="month-stat">
                <span class="rev-card-label">Part des vendeurs</span>
                <strong class="rev-card-val">{{ fmtMoney(periodStats?.sellerNet) }}</strong>
                <span class="rev-card-sub">Sommes dues aux vendeurs</span>
              </div>
              <div class="month-stat accent">
                <span class="rev-card-label">Bénéfice de la plateforme</span>
                <strong class="rev-card-val">{{ fmtMoney(periodStats?.platformFee) }}</strong>
                <span class="rev-card-sub">Commissions GSA Store</span>
              </div>
            </div>
          </section>

          <!-- Cartes stats -->
          <div class="rev-cards">
            <div class="rev-card">
              <span class="rev-card-label">Solde disponible</span>
              <strong class="rev-card-val">{{ fmtMoney(revenue.balance?.available?.[0]?.amount) }}</strong>
              <span class="rev-card-sub">{{ revenue.balance?.available?.[0]?.currency?.toUpperCase() || 'EUR' }}</span>
            </div>
            <div class="rev-card">
              <span class="rev-card-label">En attente</span>
              <strong class="rev-card-val muted">{{ fmtMoney(revenue.balance?.pending?.[0]?.amount) }}</strong>
              <span class="rev-card-sub">pending</span>
            </div>
            <div class="rev-card">
              <span class="rev-card-label">Encaissé (charges)</span>
              <strong class="rev-card-val">{{ fmtMoney(revenue.stats?.chargesTotal) }}</strong>
              <span class="rev-card-sub">total payé par les clients</span>
            </div>
            <div class="rev-card">
              <span class="rev-card-label">Transféré aux vendeurs</span>
              <strong class="rev-card-val">{{ fmtMoney(revenue.stats?.transfersTotal) }}</strong>
              <span class="rev-card-sub">75% part vendeur</span>
            </div>
            <div class="rev-card highlight">
              <span class="rev-card-label">Net plateforme</span>
              <strong class="rev-card-val">{{ fmtMoney(revenue.stats?.netTotal) }}</strong>
              <span class="rev-card-sub">= encaissé − reversé aux vendeurs (commission)</span>
            </div>
          </div>

          <!-- Onglets internes + recherche -->
          <div class="rev-subtabs">
            <button type="button" class="rev-subtab" :class="{ active: revTab === 'sales' }" @click="revTab = 'sales'">
              Ventes par article <span class="rev-subtab-count">{{ revenue.sales?.length || 0 }}</span>
            </button>
            <button type="button" class="rev-subtab" :class="{ active: revTab === 'orders' }" @click="revTab = 'orders'">
              Commandes <span class="rev-subtab-count">{{ revenue.orders?.length || 0 }}</span>
            </button>
            <button type="button" class="rev-subtab" :class="{ active: revTab === 'charges' }" @click="revTab = 'charges'">
              Paiements Stripe <span class="rev-subtab-count">{{ revenue.charges?.length || 0 }}</span>
            </button>
            <button type="button" class="rev-subtab" :class="{ active: revTab === 'transfers' }" @click="revTab = 'transfers'">
              Versements vendeurs <span class="rev-subtab-count">{{ revenue.transfers?.length || 0 }}</span>
            </button>
            <button type="button" class="rev-subtab" :class="{ active: revTab === 'payouts' }" @click="revTab = 'payouts'">
              Virements bancaires <span class="rev-subtab-count">{{ revenue.payouts?.length || 0 }}</span>
            </button>
            <label class="rev-search">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input v-model="revSearch" type="search" placeholder="Rechercher : produit, client, vendeur, n° commande…" />
            </label>
          </div>

          <!-- Filtres du journal des ventes + archive mensuelle -->
          <div v-if="revTab === 'sales'" class="rev-filters">
            <select v-if="revenue?.sellersList?.length" v-model="sellerFilter" class="rev-filter" aria-label="Filtrer par vendeur">
              <option value="all">Tous les vendeurs</option>
              <option v-for="sl in revenue.sellersList" :key="sl.id" :value="sl.id">{{ sl.name }}</option>
            </select>
            <select v-model="revClient" class="rev-filter" aria-label="Filtrer par client">
              <option value="">Tous les clients</option>
              <option v-for="c in clientOptions" :key="c" :value="c">{{ c }}</option>
            </select>
            <select v-model="revArticle" class="rev-filter" aria-label="Filtrer par article">
              <option value="">Tous les articles</option>
              <option v-for="a in articleOptions" :key="a" :value="a">{{ a }}</option>
            </select>
            <label class="inv-date"><span>Mois</span><input v-model="revMonth" type="month" /></label>
            <label v-if="revMonth" class="inv-date"><span>Jour</span>
              <select v-model="revDay">
                <option value="">Tous</option>
                <option v-for="d in daysInRevMonth" :key="d" :value="String(d)">{{ String(d).padStart(2, '0') }}</option>
              </select>
            </label>
            <button v-if="revClient || revArticle || revMonth || sellerFilter !== 'all'" type="button" class="inv-chip" @click="resetSalesFilters">Effacer les filtres</button>
            <button type="button" class="btn-primary rev-zip" :disabled="zipBusy" @click="downloadSalesZip">
              <span v-if="zipBusy" class="spinner"></span>
              {{ zipBusy ? 'Préparation…' : (revMonth ? 'Télécharger les factures du mois (ZIP)' : 'Télécharger les factures filtrées (ZIP)') }}
            </button>
          </div>

          <!-- Ventes par article (achat groupé = 1 ligne par produit) -->
          <div v-if="revTab === 'sales'" class="table-wrap">
            <table v-if="filteredSales.length" class="admin-table">
              <thead><tr><th>N°</th><th>Date</th><th>Article</th><th>Client</th><th>Vendeur</th><th>Qté</th><th>Brut</th><th>Comm.</th><th>Commission GSA</th><th>Net vendeur</th><th>Reversement</th><th>Factures</th></tr></thead>
              <tbody>
                <tr v-for="s in filteredSales" :key="s.id">
                  <td :title="'Commande ' + s.orderId">#{{ s.saleNumber || s.id }}</td>
                  <td>{{ new Date(s.createdAt).toLocaleDateString('fr-FR') }}</td>
                  <td><strong>{{ s.title }}</strong></td>
                  <td>
                    <div v-if="s.buyerName || s.buyerEmail" class="buyer-cell">
                      <span v-if="s.buyerName" class="buyer-name">{{ s.buyerName }}</span>
                      <span v-if="s.buyerEmail" class="buyer-email">{{ s.buyerEmail }}</span>
                    </div>
                    <span v-else class="muted">-</span>
                  </td>
                  <td><span class="seller-cell">{{ s.sellerName }}</span></td>
                  <td>{{ s.quantity }}</td>
                  <td class="price-cell">{{ fmtMoney(s.gross) }}</td>
                  <td><span class="badge-comm">{{ s.feePercent }} %</span></td>
                  <td class="price-cell">{{ fmtMoney(s.platformFee) }}</td>
                  <td>{{ fmtMoney(s.sellerNet) }}</td>
                  <td><span class="rev-status" :class="s.transferStatus">{{ s.transferStatus }}</span></td>
                  <td class="actions">
                    <a class="inv-pill" :href="invoiceUrl(s.id, 'client')" title="Facture client">Client</a>
                    <a class="inv-pill" :href="invoiceUrl(s.id, 'vendeur')" title="Facture vendeur">Vendeur</a>
                    <a class="inv-pill" :href="invoiceUrl(s.id, 'plateforme')" title="Facture admin (commission plateforme)">Admin</a>
                    <a class="btn-action inv-all" :href="invoiceUrl(s.id, 'all')" title="Télécharger les 3 factures de cette vente" aria-label="Télécharger les 3 factures de cette vente">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    </a>
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="6"><strong>{{ salesTotals.count }} ligne(s)</strong></td>
                  <td class="price-cell"><strong>{{ fmtMoney(salesTotals.gross) }}</strong></td>
                  <td></td>
                  <td class="price-cell"><strong>{{ fmtMoney(salesTotals.platformFee) }}</strong></td>
                  <td><strong>{{ fmtMoney(salesTotals.sellerNet) }}</strong></td>
                  <td></td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
            <div v-else class="empty-tab">{{ revSearch ? 'Aucune vente ne correspond à cette recherche.' : 'Aucune vente enregistrée.' }}</div>
          </div>

          <!-- Commandes DB -->
          <div v-if="revTab === 'orders'" class="table-wrap">
            <table v-if="filteredOrders.length" class="admin-table">
              <thead><tr><th>#</th><th>Date</th><th>Client</th><th>Vendeur(s)</th><th>Total payé</th><th>Part vendeur</th><th>Commission plateforme</th></tr></thead>
              <tbody>
                <tr v-for="o in filteredOrders" :key="o.id">
                  <td>{{ o.id }}</td>
                  <td>{{ new Date(o.createdAt).toLocaleDateString('fr-FR') }} {{ new Date(o.createdAt).toLocaleTimeString('fr-FR', {hour:'2-digit',minute:'2-digit'}) }}</td>
                  <td>
                    <div v-if="o.buyerName || o.buyerEmail" class="buyer-cell">
                      <span v-if="o.buyerName" class="buyer-name">{{ o.buyerName }}</span>
                      <span v-if="o.buyerEmail" class="buyer-email">{{ o.buyerEmail }}</span>
                    </div>
                    <span v-else class="muted">-</span>
                  </td>
                  <td><span v-if="o.sellers" class="seller-cell">{{ o.sellers }}</span><span v-else class="muted">-</span></td>
                  <td class="price-cell">{{ fmtMoney(o.total) }}</td>
                  <td>{{ fmtMoney(o.sellerNet) }}</td>
                  <td class="price-cell">{{ fmtMoney(o.platformFee) }}</td>
                </tr>
              </tbody>
            </table>
            <div v-else class="empty-tab">{{ sellerFilter === 'all' ? 'Aucune commande enregistrée.' : 'Aucune commande pour ce vendeur.' }}</div>
          </div>

          <!-- Paiements Stripe -->
          <div v-if="revTab === 'charges'" class="table-wrap">
            <table v-if="filteredCharges.length" class="admin-table">
              <thead><tr><th>ID</th><th>Date</th><th>Client</th><th>Vendeur</th><th>Montant</th><th>Statut</th></tr></thead>
              <tbody>
                <tr v-for="c in filteredCharges" :key="c.id">
                  <td class="mono">{{ c.id }}</td>
                  <td>{{ new Date(c.created).toLocaleDateString('fr-FR') }} {{ new Date(c.created).toLocaleTimeString('fr-FR', {hour:'2-digit',minute:'2-digit'}) }}</td>
                  <td>{{ c.email || '-' }}</td>
                  <td>
                    <span v-if="c.sellerName" class="seller-cell">{{ c.sellerName }}</span>
                    <span v-else-if="c.transferDestination" class="mono muted">{{ c.transferDestination }}</span>
                    <span v-else class="muted">-</span>
                  </td>
                  <td class="price-cell">{{ fmtMoney(c.amount) }} {{ c.currency?.toUpperCase() }}</td>
                  <td><span class="rev-status" :class="c.status">{{ c.status }}</span></td>
                </tr>
              </tbody>
            </table>
            <div v-else class="empty-tab">{{ sellerFilter === 'all' ? 'Aucun paiement Stripe trouvé (mode test : utilise la carte 4000 0000 0000 0077).' : 'Aucun paiement pour ce vendeur.' }}</div>
          </div>

          <!-- Transferts vendeurs -->
          <div v-if="revTab === 'transfers'" class="table-wrap">
            <table v-if="revenue.transfers?.length" class="admin-table">
              <thead><tr><th>ID</th><th>Date</th><th>Destination</th><th>Montant</th><th>Statut</th></tr></thead>
              <tbody>
                <tr v-for="t in revenue.transfers" :key="t.id">
                  <td class="mono">{{ t.id }}</td>
                  <td>{{ new Date(t.created).toLocaleDateString('fr-FR') }} {{ new Date(t.created).toLocaleTimeString('fr-FR', {hour:'2-digit',minute:'2-digit'}) }}</td>
                  <td class="mono">{{ t.destination }}</td>
                  <td class="price-cell">{{ fmtMoney(t.amount) }} {{ t.currency?.toUpperCase() }}</td>
                  <td><span class="rev-status" :class="t.status">{{ t.status }}</span></td>
                </tr>
              </tbody>
            </table>
            <div v-else class="empty-tab">Aucun transfert.</div>
          </div>
          <!-- Virements de la plateforme vers son compte bancaire -->
          <div v-if="revTab === 'payouts'" class="table-wrap">
            <table v-if="revenue.payouts?.length" class="admin-table">
              <thead><tr><th>Date du virement</th><th>Montant</th><th>Statut</th><th>Référence</th><th>Arrivée prévue</th></tr></thead>
              <tbody>
                <tr v-for="po in revenue.payouts" :key="po.id">
                  <td>{{ new Date(po.created).toLocaleDateString('fr-FR') }}</td>
                  <td class="price-cell">{{ fmtMoney(po.amount) }} {{ po.currency?.toUpperCase() }}</td>
                  <td><span class="rev-status" :class="po.status">{{ po.status }}</span></td>
                  <td class="mono">{{ po.reference || po.id }}</td>
                  <td>{{ po.arrival ? new Date(po.arrival).toLocaleDateString('fr-FR') : '-' }}</td>
                </tr>
              </tbody>
            </table>
            <div v-else class="empty-tab">Aucun virement vers le compte bancaire</div>
          </div>
        </template>

        <div v-else class="rev-loading error">Impossible de charger les revenus.</div>
      </div>

      <!-- ==================== MAINTENANCE ==================== -->
      <div v-if="activeTab === 'maintenance'" class="tab-content">
        <div class="tab-header">
          <div><h2>Maintenance du site</h2><p class="tab-desc">Prévenez les visiteurs pendant une intervention et gardez l’accès à l’administration</p></div>
          <span class="maintenance-state" :class="{ active: maintenanceForm.enabled }"><i></i>{{ maintenanceForm.enabled ? 'Maintenance activée' : 'Site en ligne' }}</span>
        </div>
        <div class="maintenance-admin-grid">
          <section class="editor-card maintenance-controls">
            <div class="maintenance-switch-row">
              <div><h3>Mode maintenance</h3><p>Les visiteurs verront la page d’information pendant que vous travaillez.</p></div>
              <button type="button" class="maintenance-switch" :class="{ enabled: maintenanceForm.enabled }" role="switch" :aria-checked="maintenanceForm.enabled" :disabled="maintenanceSaving || maintenanceLoading" @click="maintenanceForm.enabled = !maintenanceForm.enabled">
                <span></span>{{ maintenanceForm.enabled ? 'ON' : 'OFF' }}
              </button>
            </div>
            <div class="field maintenance-message-field">
              <label for="maintenance-message">Message pour les visiteurs</label>
              <textarea id="maintenance-message" v-model="maintenanceForm.message" rows="4" maxlength="300" placeholder="Expliquez brièvement l’intervention en cours…"></textarea>
              <small>{{ maintenanceForm.message.length }}/300 caractères</small>
            </div>
            <div class="launch-card">
              <div class="maintenance-switch-row">
                <div><h3>Compte à rebours de réouverture</h3><p>Affiche une page de lancement avec le temps restant. À zéro, la maintenance s’arrête et le site s’ouvre tout seul.</p></div>
                <button type="button" class="maintenance-switch" :class="{ enabled: launchEnabled }" role="switch" :aria-checked="launchEnabled" @click="launchEnabled = !launchEnabled">
                  <span></span>{{ launchEnabled ? 'ON' : 'OFF' }}
                </button>
              </div>
              <div v-if="launchEnabled" class="launch-fields">
                <div class="launch-row">
                  <div class="field"><label for="launch-date">Date d’ouverture</label><input id="launch-date" v-model="launchDate" type="date" /></div>
                  <div class="field"><label for="launch-time">Heure</label><input id="launch-time" v-model="launchTime" type="time" /></div>
                </div>
                <div class="launch-presets">
                  <button type="button" @click="setLaunchIn(24)">Dans 24 h</button>
                  <button type="button" @click="setLaunchIn(48)">Dans 48 h</button>
                  <button type="button" @click="setLaunchIn(72)">Dans 72 h</button>
                </div>
                <small v-if="launchPreview">Ouverture : {{ launchPreview }}. Les admins gardent l’accès pendant le compte à rebours.</small>
              </div>
            </div>
            <div class="maintenance-admin-note"><span>ⓘ</span> Les pages d’administration et de connexion restent accessibles.</div>
            <button class="btn-primary maintenance-save" :disabled="maintenanceSaving || maintenanceLoading" @click="saveMaintenanceSettings">
              <span v-if="maintenanceSaving" class="spinner"></span>
              {{ maintenanceSaving ? 'Enregistrement…' : 'Enregistrer les réglages' }}
            </button>
            <p v-if="maintenanceSaved" class="maintenance-saved">Réglages enregistrés ✓</p>
          </section>
          <section class="maintenance-preview-card">
            <div class="maintenance-preview-heading"><span>Aperçu visiteur</span><span class="preview-dot"></span></div>
            <div class="maintenance-preview">
              <div class="maintenance-preview-mark">G</div>
              <span class="maintenance-preview-label">Une petite pause pour mieux revenir</span>
              <h3>On améliore<br />votre <span>terrain de jeu.</span></h3>
              <p>{{ maintenanceForm.message || defaultMaintenanceMessage }}</p>
              <div class="maintenance-preview-status"><i></i> Nous sommes sur le coup</div>
              <div class="preview-orbit orbit-a"></div><div class="preview-orbit orbit-b"></div>
            </div>
          </section>
        </div>
      </div>

      <div v-if="activeTab === 'themes'" class="tab-content">
        <div class="tab-header">
          <div><h2>Thèmes</h2><p class="tab-desc">Habillage du site pour les fêtes : guirlande, neige, couleurs chaudes et compte à rebours</p></div>
          <span class="maintenance-state" :class="{ active: noelPreviewActive }"><i></i>{{ noelPreviewActive ? 'Noël visible sur le site' : 'Thème de Noël masqué' }}</span>
        </div>
        <section class="editor-card theme-card">
          <h3>Thème de Noël</h3>
          <p class="theme-note">Les visiteurs peuvent aussi le couper eux-mêmes avec le bouton flocon en bas à droite du site.</p>
          <div class="theme-options" role="radiogroup" aria-label="Thème de Noël">
            <label class="theme-option" :class="{ selected: themeNoel === 'auto' }">
              <input type="radio" name="theme-noel" value="auto" v-model="themeNoel" />
              <strong>Automatique</strong><span>Actif du 1er décembre au 6 janvier, puis coupé tout seul</span>
            </label>
            <label class="theme-option" :class="{ selected: themeNoel === 'on' }">
              <input type="radio" name="theme-noel" value="on" v-model="themeNoel" />
              <strong>Toujours activé</strong><span>Visible tout de suite, quelle que soit la date</span>
            </label>
            <label class="theme-option" :class="{ selected: themeNoel === 'off' }">
              <input type="radio" name="theme-noel" value="off" v-model="themeNoel" />
              <strong>Désactivé</strong><span>Le site garde son apparence normale</span>
            </label>
          </div>
          <button class="btn-primary" :disabled="themeSaving" @click="saveTheme">
            <span v-if="themeSaving" class="spinner"></span>
            {{ themeSaving ? 'Enregistrement…' : 'Enregistrer' }}
          </button>
          <p v-if="themeSaved" class="maintenance-saved">Thème enregistré ✓ (visible sous 30 secondes sur le site)</p>
        </section>
      </div>

    </main>
  </div>
  <ToastNotif ref="toastRef" />
  <ConfirmModal ref="confirmRef" />

  <!-- Fiche utilisateur : achats + gestion du compte -->
  <Teleport to="body">
    <Transition name="drop">
      <div v-if="userModal" class="modal-overlay">
        <div class="seller-detail-modal user-modal" role="dialog" aria-label="Fiche utilisateur">
          <div class="seller-detail-head">
            <div class="seller-detail-avatar">
              <img v-if="userModal.avatarUrl" :src="userModal.avatarUrl" :alt="userModal.displayName" />
              <span v-else>{{ (userModal.displayName || userModal.email || '?')[0].toUpperCase() }}</span>
            </div>
            <div class="seller-detail-id">
              <h3>{{ userModal.displayName || userModal.email }}</h3>
              <span>{{ userModal.email }}</span>
            </div>
            <button class="modal-close" aria-label="Fermer" @click="userModal = null"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
          </div>

          <div class="seller-detail-grid">
            <div class="seller-detail-item"><span class="dd-label">Rôle</span><strong>{{ userModal.role }}</strong></div>
            <div class="seller-detail-item"><span class="dd-label">Inscription</span><strong>{{ userModal.createdAt ? new Date(userModal.createdAt).toLocaleDateString('fr-FR') : '-' }}</strong></div>
            <div class="seller-detail-item"><span class="dd-label">Statut</span><strong :class="userModal.isBanned ? 'ban-state' : ''">{{ userModal.isBanned ? 'Banni' : 'Actif' }}</strong></div>
            <div v-if="userModal.isBanned && userModal.banReason" class="seller-detail-item"><span class="dd-label">Motif</span><strong>{{ userModal.banReason }}</strong></div>
          </div>

          <div class="u-purchases">
            <span class="dd-label">Historique des achats</span>
            <label v-if="userPurchases.length" class="u-search">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input v-model="userPurchaseSearch" type="search" placeholder="Rechercher un article" aria-label="Rechercher un article acheté" />
            </label>
            <div v-if="userPurchasesLoading" class="rev-loading">Chargement…</div>
            <div v-else-if="userPurchases.length" class="u-scroll">
            <table class="admin-table">
              <thead><tr><th>Date</th><th>Article</th><th>Prix payé</th></tr></thead>
              <tbody>
                <tr v-for="pu in filteredPurchases" :key="pu.id">
                  <td>{{ new Date(pu.date).toLocaleDateString('fr-FR') }}</td>
                  <td>{{ pu.title }}<span v-if="pu.quantity > 1" class="muted"> ×{{ pu.quantity }}</span></td>
                  <td class="price-cell">{{ fmtMoney(pu.paid) }}</td>
                </tr>
              </tbody>
            </table>
            <div v-if="!filteredPurchases.length" class="empty-tab" style="padding:24px">Aucun article ne correspond</div>
            </div>
            <div v-else class="empty-tab" style="padding:24px">Aucun achat</div>
          </div>

          <div class="seller-detail-actions">
            <button v-if="userModal.role === 'seller'" class="btn-ghost" @click="revokeSeller(userModal)">Révoquer le rôle vendeur</button>
            <button v-if="userModal.role !== 'admin' && !userModal.isBanned" class="btn-ghost ban-btn" @click="banUser(userModal)">Bannir l'utilisateur</button>
            <button v-if="userModal.isBanned" class="btn-primary" @click="unbanUser(userModal)">Rétablir l'accès</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- Modal détail demande vendeur -->
  <Teleport to="body">
    <Transition name="drop">
      <div v-if="sellerModal" class="modal-overlay">
        <div class="seller-detail-modal anim-scale">
          <div class="seller-detail-head">
            <div class="seller-detail-avatar">
              <img v-if="sellerModal.avatarUrl" :src="sellerModal.avatarUrl" :alt="sellerModal.displayName" />
              <span v-else>{{ (sellerModal.displayName || sellerModal.email || '?')[0].toUpperCase() }}</span>
            </div>
            <div class="seller-detail-id">
              <h3>{{ sellerModal.displayName || sellerModal.email }}</h3>
              <span>{{ sellerModal.email }}</span>
            </div>
            <button class="modal-close" @click="sellerModal = null"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
          </div>

          <div class="seller-detail-grid">
            <div class="seller-detail-item">
              <span class="dd-label">Boutique</span>
              <strong>{{ sellerModal.shopName || '-' }}</strong>
            </div>
            <div class="seller-detail-item">
              <span class="dd-label">Discord</span>
              <strong class="dd-discord">
                <IconDiscord :size="14" />
                {{ sellerModal.discordTag || '-' }}
              </strong>
            </div>
            <div class="seller-detail-item">
              <span class="dd-label">Demande envoyée le</span>
              <strong>{{ sellerModal.createdAt ? new Date(sellerModal.createdAt).toLocaleDateString('fr-FR') : '-' }}</strong>
            </div>
            <div class="seller-detail-item">
              <span class="dd-label">Statut</span>
              <strong class="dd-status pending">En attente</strong>
            </div>
          </div>

          <div class="seller-detail-desc">
            <span class="dd-label">Description</span>
            <p>{{ sellerModal.sellerDescription || 'Aucune description fournie.' }}</p>
          </div>

          <div class="seller-detail-actions">
            <button class="btn-accept" @click="approveSeller(sellerModal.id)">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
              Accepter
            </button>
            <button class="btn-refuse" @click="rejectSeller(sellerModal.id)">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              Refuser
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- Name prompt for featured -->
  <div v-if="featPrompt.show" ref="featOverlay" class="modal-overlay">
    <div ref="featCard" class="prompt-card">
      <div class="modal-header"><h3>Ajouter</h3></div>
      <div class="modal-body">
        <div class="field"><label>Nom</label><input v-model="featPrompt.name" @keyup.enter="confirmFeatName" type="text" placeholder="Nom de la personne" /></div>
      </div>
      <div class="modal-actions">
        <button class="btn-cancel" @click="cancelFeat">Annuler</button>
        <button class="btn-primary" @click="confirmFeatName">Continuer</button>
      </div>
    </div>
  </div>

  <!-- Product form modal -->
  <div v-if="showProductForm" ref="prodOverlay" class="modal-overlay">
    <div ref="prodCard" class="form-modal form-modal-lg prod-modal">
      <div class="modal-header">
        <div>
          <h3>{{ editingId ? 'Modifier le produit' : 'Créer un produit' }}</h3>
          <p class="modal-sub">Renseignez les informations de votre produit</p>
        </div>
        <button class="modal-close" @click="closeProductForm"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
      </div>

      <div class="modal-body form-body">
        <!-- 1. Informations -->
        <div class="form-section">
          <div class="form-section-title"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg> Informations</div>
          <div class="form-grid-2">
            <div class="field"><label>Titre *</label><input v-model="productForm.title" type="text" placeholder="Pack Bâtiments..." /></div>
            <div class="field"><label>Description courte *</label><input v-model="productForm.shortDescription" type="text" placeholder="Courte description..." /></div>
            <div class="field field-full"><label>Description longue *</label><RichTextEditor v-model="productForm.description" label="Description longue" placeholder="Description détaillée du produit..." :min-height="160" /></div>
            <div class="field field-full"><label>Guide d'installation *</label><RichTextEditor v-model="productForm.installation" label="Guide d'installation" placeholder="Instructions d'installation..." :min-height="120" /></div>
          </div>
        </div>

        <!-- 2. Paramètres -->
        <div class="form-section">
          <div class="form-section-title"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33"/><path d="M4.6 15a1.65 1.65 0 0 0-.33 1.82l-.06.06a2 2 0 1 0 2.83 2.83l.06-.06a1.65 1.65 0 0 1 1.82-.33"/><path d="M14 2h-4v4a2 2 0 0 0 2 2v0a2 2 0 0 0 2-2V2z"/></svg> Paramètres</div>
          <div class="form-grid-2">
            <div class="field"><label>Catégories * <small>(plusieurs possibles)</small></label>
              <div class="cat-multi">
                <button v-for="c in categories" :key="c.slug" type="button" class="cat-chip" :class="{ on: productForm.categories.includes(c.slug) }" @click="toggleCat(c.slug)">{{ c.name }}</button>
                <span v-if="!categories.length" class="tag-empty">Aucune catégorie - créez-en dans l'onglet Catégories</span>
              </div>
            </div>
            <div class="field"><label>Vendeur *</label><select v-model="productForm.sellerSlug"><option value="" disabled>Sélectionner</option><option v-for="s in sellers" :key="s.slug" :value="s.slug">{{ s.username }}</option></select></div>
            <div class="field"><label>Plateforme</label>
              <select v-if="!platformCustom" v-model="productForm.platform">
                <option v-if="productForm.platform && !platformPresets.includes(productForm.platform)" :value="productForm.platform">{{ productForm.platform }}</option>
                <option v-for="pf in platformPresets" :key="pf" :value="pf">{{ pf }}</option>
                <option value="__custom">Autre…</option>
              </select>
              <input v-else v-model="productForm.platform" type="text" placeholder="Nom de la plateforme" @blur="platformCustom = false" />
            </div>
            <div class="field price-fields">
              <div class="price-inner">
                <div class="field"><label>Prix (€) <small style="color:var(--text-muted)">0 = gratuit</small></label><input v-model="productForm.price" type="number" step="0.01" min="0" placeholder="0.00" /></div>
                <div class="field"><label>Remise (%)</label><input v-model="productForm.discountPercent" type="number" min="0" max="100" placeholder="0" /></div>
                <div class="field">
                  <label>Commission GSA (%)</label>
                  <input v-model="productForm.commissionPercent" type="number" min="0" max="100" step="0.5" :placeholder="'Défaut plateforme (' + defaultCommission + ' %)'" />
                  <small class="field-hint">Commission prélevée sur CE produit. Vide = taux plateforme. Modifiable à tout moment : les ventes déjà passées gardent leur taux.</small>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 3. Média & Fichier -->
        <div class="form-section">
          <div class="form-section-title"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg> Média &amp; Fichier</div>
          <div class="form-grid-2">
            <div class="field">
              <label>Image du produit</label>
              <div v-if="!uploadThumb" class="thumb-zone" @click="thumbInput?.click()" @dragover.prevent @drop.prevent="handleThumbUpload">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                <span>Cliquez ou glissez une image</span>
                <small>PNG, JPG, WEBP (Max 8 Mo)</small>
              </div>
              <div v-else class="thumb-preview">
                <img :src="uploadThumb" alt="Preview" />
                <button class="thumb-remove" @click="removeThumb"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
              </div>
              <input ref="thumbInput" type="file" accept="image/png,image/jpeg" style="display:none" @change="handleThumbUpload" />
            </div>
            <div class="field">
              <label>Fichier du produit (zip)</label>
              <div v-if="!uploadFile && !existingFile" class="file-zone" @click="fileInput?.click()" @dragover.prevent @drop.prevent="handleFileUpload">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><polyline points="9 15 12 12 15 15"/></svg>
                <span>Glissez votre fichier zip ici</span>
                <small>Max 2 Go - un seul fichier par produit</small>
              </div>
              <div v-else-if="uploadFile" class="file-preview">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--green)" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><polyline points="9 15 12 12 15 15"/></svg>
                <span class="file-name">{{ uploadFileName }} <small class="file-size">{{ formatSize(uploadFileSize) }}</small></span>
                <button type="button" class="file-remove" @click="removeFile">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  Annuler
                </button>
              </div>
              <div v-else class="file-preview current">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--green)" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><polyline points="9 15 12 12 15 15"/></svg>
                <span class="file-name">{{ existingFile.filename }} <small class="file-size">{{ formatSize(existingFile.file_size) }}</small></span>
                <span class="file-current-label">Fichier actuel</span>
                <button type="button" class="file-replace" @click="fileInput?.click()">Remplacer</button>
                <button type="button" class="file-remove" @click="deleteExistingFile" title="Supprimer le fichier">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  Supprimer
                </button>
              </div>
              <input ref="fileInput" type="file" accept=".zip,.rar,.7z" style="display:none" @change="handleFileUpload" />
            </div>
            <div class="field">
              <label>Vidéo (lien YouTube)</label>
              <input v-model="productForm.videoUrl" type="url" placeholder="https://www.youtube.com/watch?v=..." />
            </div>
            <div class="field field-full">
              <label>{{ editingId ? 'Images existantes' : 'Images supplémentaires (galerie)' }}</label>
              <div class="media-grid">
                <div v-for="m in productMedia" :key="m.id" class="media-item">
                  <img :src="m.thumbnail || m.url" alt="" />
                  <button type="button" class="media-remove" @click="removeMedia(m.id)" title="Retirer cette image"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
                </div>
                <div v-for="(pm, i) in pendingMedia" :key="'p'+i" class="media-item">
                  <img :src="pm" :alt="'Image à ajouter'">
                  <button type="button" class="media-remove" @click="pendingMedia.splice(i, 1)" title="Retirer"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
                </div>
                <button type="button" class="media-add" @click="addMediaImage" title="Ajouter une image"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></button>
              </div>
              <small v-if="!editingId" class="field-hint">Ajoutez autant d'images que vous voulez - elles sont envoyées sur R2 juste après la création du produit.</small>
            </div>
          </div>
        </div>

        <!-- 4. Tags -->
        <div class="form-section">
          <div class="form-section-title"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg> Tags</div>
          <div class="field">
            <div class="tag-dropdown">
              <div class="tag-trigger" @click="tagOpen = !tagOpen">
                <span v-if="selectedTags.length">{{ selectedTags.length }} tag(s) sélectionné(s)</span>
                <span v-else class="ph">Sélectionner des tags…</span>
                <svg :class="{ open: tagOpen }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
              </div>
              <div v-if="tagOpen" class="tag-menu">
                <label v-for="t in allTags" :key="t" class="tag-opt" :class="{ checked: selectedTags.includes(t) }">
                  <input type="checkbox" :checked="selectedTags.includes(t)" @change="toggleTag(t)" />
                  <span>#{{ t }}</span>
                </label>
                <div v-if="!allTags.length" class="tag-empty">Aucun tag disponible</div>
                <div class="tag-create">
                  <input v-model="newProductTag" placeholder="Créer un tag…" @keyup.enter="createProductTag" />
                  <button @click="createProductTag" title="Ajouter le tag">+</button>
                </div>
              </div>
            </div>
            <div v-if="selectedTags.length" class="tag-pills">
              <span v-for="t in selectedTags" :key="t" class="tag-pill">
                #{{ t }}
                <button @click="removeTag(t)"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="modal-actions">
        <label class="check-field"><input type="checkbox" v-model="productForm.isHidden" /> Masqué (caché du catalogue)</label>
        <div class="modal-action-btns">
          <button class="btn-cancel" @click="closeProductForm">Annuler</button>
          <button class="btn-primary" :disabled="saving" @click="saveProduct">{{ saving ? (uploadPct >= 0 ? 'Envoi du fichier ' + uploadPct + ' %' : 'Enregistrement…') : (editingId ? 'Enregistrer les modifications' : (uploadFile ? 'Créer et uploader' : 'Créer le produit')) }}</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Ambassador form modal -->
  <div v-if="showAmbForm" ref="ambOverlay" class="modal-overlay">
    <div ref="ambCard" class="form-modal" style="max-width:480px">
      <div class="modal-header"><h3>Nouveau code ambassadeur</h3><button class="modal-close" @click="showAmbForm = false"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button></div>
      <div class="modal-body form-body">
        <div class="field"><label>Code <small>(optionnel)</small></label><input v-model="ambForm.code" type="text" placeholder="ex: AMI20" /></div>
        <div class="field"><label>Nom de l'ambassadeur *</label><input v-model="ambForm.name" type="text" placeholder="Jean Dupont" required /></div>
        <div class="field"><label>Contact</label><input v-model="ambForm.contact" type="text" placeholder="Discord, email..." /></div>
        <div class="form-row">
          <div class="field" style="flex:1"><label>Type</label><select v-model="ambForm.discountType"><option value="percent">Pourcentage</option><option value="fixed">Montant fixe</option></select></div>
          <div class="field" style="flex:1"><label>Valeur</label><input v-model.number="ambForm.discountValue" type="number" min="1" :max="ambForm.discountType === 'percent' ? 100 : 999" placeholder="20" /></div>
        </div>
        <div class="form-row">
          <div class="field" style="flex:1"><label>Utilisations max</label><input v-model.number="ambForm.maxUses" type="number" min="0" placeholder="Illimité" /></div>
          <div class="field" style="flex:1"><label>Points par utilisation</label><input v-model.number="ambForm.points" type="number" min="1" placeholder="1" /></div>
        </div>
        <div class="field"><label>Note / Récompense</label><input v-model="ambForm.reward" type="text" placeholder="Ex: 1 mois de commission à 20%" /></div>
      </div>
      <div class="modal-actions">
        <button class="btn-ghost" @click="showAmbForm = false">Annuler</button>
        <button class="btn-primary" :disabled="ambSaving" @click="saveAmbCode">{{ ambSaving ? 'Création…' : 'Créer le code' }}</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useSeoMeta({ title: 'Administration - GSA Store', robots: 'noindex, nofollow' })
useHead({ link: [{ rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap' }] })
const { user, logout, checkAuth, checked: authChecked } = useAuth()
const config = useRuntimeConfig()
const api = config.public.apiOrigin
const { update: updateMaintenance, defaultMessage: defaultMaintenanceMessage } = useMaintenance()
const maintenanceForm = reactive({ enabled: false, message: defaultMaintenanceMessage })
const maintenanceLoading = ref(false)
const maintenanceSaving = ref(false)
const maintenanceSaved = ref(false)
// Compte à rebours de réouverture (page de lancement)
const launchEnabled = ref(false)
const launchDate = ref('')
const launchTime = ref('')
function setLaunchFrom(iso: string) {
  const d = new Date(iso)
  const two = (n: number) => String(n).padStart(2, '0')
  launchDate.value = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
  launchTime.value = `${two(d.getHours())}:${two(d.getMinutes())}`
}
function setLaunchIn(hours: number) {
  const d = new Date(Date.now() + hours * 3600000)
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0)
  setLaunchFrom(d.toISOString())
}
const launchIso = computed(() => {
  if (!launchEnabled.value || !launchDate.value || !launchTime.value) return ''
  const d = new Date(`${launchDate.value}T${launchTime.value}`)
  return Number.isNaN(d.getTime()) ? '' : d.toISOString()
})
const launchPreview = computed(() => launchIso.value ? new Date(launchIso.value).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '')

// Thème de Noël (réglage du site : auto / on / off)
const themeNoel = ref<'auto' | 'on' | 'off'>('auto')
const themeSaving = ref(false)
const themeSaved = ref(false)
const noelPreviewActive = computed(() => {
  if (themeNoel.value === 'on') return true
  if (themeNoel.value === 'off') return false
  const d = new Date()
  return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6)
})
async function saveTheme() {
  themeSaving.value = true
  themeSaved.value = false
  try {
    await $fetch(api + '/api/admin/settings', { credentials: 'include', method: 'PATCH', body: { themeNoel: themeNoel.value } })
    useState<string>('site-theme-noel', () => 'auto').value = themeNoel.value
    themeSaved.value = true
    toastRef.value?.show('success', 'Thème enregistré')
  } catch (error: any) {
    toastRef.value?.show('error', error?.data?.statusMessage || 'Impossible d’enregistrer le thème')
  } finally {
    themeSaving.value = false
  }
}

// Garde admin : côté client uniquement - on attend la vérification d'auth
// (sinon user est null au setup → redirect home à CHAQUE chargement, même admin).
// Au SSR on ne redirige pas : le shell rend, le client valide après hydration
// (les données sont de toute façon protégées par l'API requireAdmin).
if (process.client) {
  await checkAuth()
  // Redirige seulement si le serveur a bien répondu : une lenteur passagère ne doit pas renvoyer vers l'accueil
  if (authChecked.value && user.value?.role !== 'admin') navigateTo('/')
}

const activeTab = ref('products')
const tabs = [
  { id:'products', label:'Produits', icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>' },
  { id:'categories', label:'Catégories', icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>' },
  { id:'users', label:'Utilisateurs', icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>' },
  { id:'featured', label:'Mise en avant', icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>' },
  { id:'ambassadors', label:'Ambassadeurs', icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>' },
  { id:'sellers', label:'Vendeurs', icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>' },
  { id:'tags', label:'Tags', icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.83z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>' },
  { id:'revenue', label:'Revenus', icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>' },
  { id:'maintenance', label:'Maintenance', icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3 18l3 3 5.3-5.3a5 5 0 0 0 6.4-6.4L14 13l-3-3z"/><path d="m15 5 4 4"/></svg>' },
  { id:'themes', label:'Thèmes', icon:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M4.5 7l15 10M19.5 7l-15 10"/></svg>' },
]

async function loadMaintenanceSettings() {
  maintenanceLoading.value = true
  try {
    const result = await $fetch(api + '/api/admin/settings', { credentials: 'include' })
    maintenanceForm.enabled = Boolean(result.maintenanceMode)
    maintenanceForm.message = result.maintenanceMessage || defaultMaintenanceMessage
    updateMaintenance(maintenanceForm.enabled, maintenanceForm.message, result.launchAt || '', result.launchFrom || '')
    launchEnabled.value = Boolean(result.launchAt)
    if (result.launchAt) setLaunchFrom(result.launchAt)
    themeNoel.value = ['on', 'off'].includes(result.themeNoel) ? result.themeNoel : 'auto'
  } catch (error: any) {
    toastRef.value?.show('error', error?.data?.statusMessage || 'Impossible de charger les réglages de maintenance')
  } finally {
    maintenanceLoading.value = false
  }
}

async function saveMaintenanceSettings() {
  if (launchEnabled.value) {
    if (!launchIso.value) return toastRef.value?.show('error', 'Choisissez la date et l’heure d’ouverture')
    if (new Date(launchIso.value).getTime() <= Date.now() + 30000) return toastRef.value?.show('error', 'La date d’ouverture doit être dans le futur')
    maintenanceForm.enabled = true // le compte à rebours s'affiche sur la page de maintenance
  }
  maintenanceSaving.value = true
  maintenanceSaved.value = false
  try {
    await $fetch(api + '/api/admin/settings', {
      credentials: 'include',
      method: 'PATCH',
      body: { maintenanceMode: maintenanceForm.enabled, maintenanceMessage: maintenanceForm.message.slice(0, 300), launchAt: launchIso.value },
    })
    maintenanceForm.message = maintenanceForm.message.slice(0, 300)
    updateMaintenance(maintenanceForm.enabled, maintenanceForm.message, launchIso.value, '')
    maintenanceSaved.value = true
    toastRef.value?.show('success', maintenanceForm.enabled ? 'Mode maintenance activé' : 'Réglages de maintenance enregistrés')
  } catch (error: any) {
    toastRef.value?.show('error', error?.data?.statusMessage || 'Impossible d’enregistrer les réglages')
  } finally {
    maintenanceSaving.value = false
  }
}

// ─── Ambassadors ──────────────────────────────────────
const ambCodes = ref<any[]>([])
const ambLoading = ref(false)
const showAmbForm = ref(false)
const ambSaving = ref(false)
const ambForm = reactive({
  code: '', name: '', contact: '', discountType: 'percent', discountValue: 0, maxUses: 0, points: 1, reward: ''
})

// ─── Tags ─────────────────────────────────────────────
const tagList = ref<any[]>([])
const newTagName = ref('')
const editingTagId = ref<number | null>(null)
const editTagName = ref('')

async function loadTags() {
  try {
    const r = await $fetch(api + '/api/admin/tags', { credentials: 'include' })
    tagList.value = r.tags || []
    // Le dropdown produit attend des strings
    allTags.value = tagList.value.map((t: any) => t.name)
  } catch { allTags.value = []; tagList.value = [] }
}
async function addTag() {
  const name = newTagName.value.trim()
  if (!name) return
  try {
    await $fetch(api + '/api/admin/tags', { credentials: 'include', method: 'POST', body: { name } })
    newTagName.value = ''
    toastRef.value?.show('success', 'Tag créé')
    await loadTags()
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.message || 'Erreur')
  }
}
function startTagRename(tg: any) { editingTagId.value = tg.id; editTagName.value = tg.name }
async function saveTagRename(tg: any) {
  const name = editTagName.value.trim()
  if (!name || name === tg.name) { editingTagId.value = null; return }
  try {
    await $fetch(api + '/api/admin/tags/' + tg.id, { credentials: 'include', method: 'PATCH', body: { name } })
    editingTagId.value = null
    toastRef.value?.show('success', 'Tag renommé')
    await loadTags()
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.message || 'Erreur')
  }}
async function deleteTag(tg: any) {
  const ok = await confirmRef.value?.ask({ title: 'Supprimer le tag', message: `Le tag "#${tg.name}" sera retiré de tous les produits.`, confirmText: 'Supprimer', danger: true })
  if (!ok) return
  try {
    await $fetch(api + '/api/admin/tags/' + tg.id, { credentials: 'include', method: 'DELETE' })
    toastRef.value?.show('success', 'Tag supprimé')
    await loadTags()
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.message || 'Erreur')
  }
}
// ─── Catégories ───────────────────────────────────────
const categoryList = ref<any[]>([])
// Recharge la liste à chaque ouverture de l'onglet (elle pouvait rester vide après un échec au chargement de la page)
watch(() => activeTab.value, (t) => { if (t === 'categories') loadCategories() })
const catForm = reactive({ name: '', slug: '', description: '' })
const catEditingId = ref<number | null>(null)
const catSaving = ref(false)
const showCatModal = ref(false)

const categoryError = ref('')
async function loadCategories() {
  categoryError.value = ''
  try {
    const r: any = await $fetch(api + '/api/admin/categories', { credentials: 'include', timeout: 30000 })
    categoryList.value = Array.isArray(r?.categories) ? r.categories : []
  } catch (e: any) {
    // Plus d'échec silencieux : la raison s'affiche dans l'onglet (avant, la liste restait simplement vide)
    console.error('[admin] catégories :', e)
    categoryError.value = e?.data?.statusMessage || e?.statusMessage || e?.message || 'erreur inconnue'
    return
  }
  // Synchronise aussi le menu catégorie du formulaire produit (séparé : une erreur ici ne vide plus la liste)
  try { categories.value = categoryList.value } catch { /* ignoré */ }
}
function resetCatForm() { catForm.name = ''; catForm.slug = ''; catForm.description = ''; catEditingId.value = null }
function openCatModal() { resetCatForm(); showCatModal.value = true }
function openCatEdit(c: any) {
  catEditingId.value = c.id
  catForm.name = c.name
  catForm.slug = c.slug || ''
  catForm.description = c.description || ''
  showCatModal.value = true
}
async function submitCategory() {
  const name = catForm.name.trim()
  if (!name) return
  catSaving.value = true
  try {
    if (catEditingId.value) {
      await $fetch(api + '/api/admin/categories/' + catEditingId.value, { credentials: 'include', method: 'PATCH', body: { ...catForm } })
      toastRef.value?.show('success', 'Catégorie modifiée')
    } else {
      await $fetch(api + '/api/admin/categories', { credentials: 'include', method: 'POST', body: { ...catForm } })
      toastRef.value?.show('success', 'Catégorie créée')
    }
    resetCatForm()
    showCatModal.value = false
    await loadCategories()
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.message || 'Erreur')
  } finally { catSaving.value = false }
}
async function deleteCategory(c: any) {
  const ok = await confirmRef.value?.ask({ title: 'Supprimer la catégorie', message: `La catégorie "${c.name}" sera supprimée.`, confirmText: 'Supprimer', danger: true })
  if (!ok) return
  try {
    await $fetch(api + '/api/admin/categories/' + c.id, { credentials: 'include', method: 'DELETE' })
    toastRef.value?.show('success', 'Catégorie supprimée')
    await loadCategories()
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.message || 'Erreur')
  }
}
async function loadAmbCodes() {
  ambLoading.value = true
  try {
    const res = await $fetch(api + '/api/admin/promo-codes', { credentials: 'include' })
    ambCodes.value = res.items || res.codes || (Array.isArray(res) ? res : [])
  } catch { ambCodes.value = [] }
  finally { ambLoading.value = false }
}

async function saveAmbCode() {
  if (!ambForm.name || ambForm.discountValue <= 0) return
  ambSaving.value = true
  try {
    await $fetch(api + '/api/admin/promo-codes', { credentials: 'include',
      method: 'POST',
      body: {
        code: ambForm.code.trim() || undefined,
        ambassadorName: ambForm.name.trim(),
        ambassadorContact: ambForm.contact.trim(),
        discountType: ambForm.discountType,
        discountValue: ambForm.discountValue,
        maxRedemptions: ambForm.maxUses > 0 ? ambForm.maxUses : null,
        pointsPerRedemption: ambForm.points,
        rewardNote: ambForm.reward.trim()
      }
    })
    showAmbForm.value = false
    toastRef.value?.show('success', 'Code ambassadeur créé')
    loadAmbCodes()
    Object.assign(ambForm, { code: '', name: '', contact: '', discountType: 'percent', discountValue: 0, maxUses: 0, points: 1, reward: '' })
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.message || 'Erreur')
  }
  finally { ambSaving.value = false }
}

// ─── Products ──────────────────────────────────────────
const products = ref<any[]>([])
// Liste active = produits non masqués ; la case « Voir les masqués » les fait réapparaître
const showHiddenProducts = ref(false)
const visibleProducts = computed(() => {
  if (showHiddenProducts.value) return products.value
  return products.value.filter((p: any) => !p.is_hidden)
})
const hiddenProductsCount = computed(() => products.value.filter((p: any) => p.is_hidden).length)
const sellerRequests = ref<any[]>([])
// Historique des demandes vendeur (avec preuve d'acceptation du contrat)
const sellerView = ref<'pending' | 'history'>('pending')
const sellerHistory = ref<any[]>([])
const historyLoading = ref(false)
const historySearch = ref('')
const historyFilter = ref<'all' | 'approved' | 'refused' | 'pending' | 'terms'>('all')
const historyFilters = computed(() => [
  { id: 'all', label: 'Tous', count: sellerHistory.value.length },
  { id: 'approved', label: 'Acceptés', count: sellerHistory.value.filter(h => h.status === 'approved').length },
  { id: 'refused', label: 'Refusés', count: sellerHistory.value.filter(h => h.status === 'refused').length },
  { id: 'pending', label: 'En attente', count: sellerHistory.value.filter(h => h.status === 'pending').length },
  { id: 'terms', label: 'Contrat accepté', count: sellerHistory.value.filter(h => h.termsAccepted).length },
])
const filteredHistory = computed(() => {
  const q = historySearch.value.trim().toLowerCase()
  return sellerHistory.value.filter(h => {
    if (historyFilter.value === 'terms') { if (!h.termsAccepted) return false }
    else if (historyFilter.value !== 'all' && h.status !== historyFilter.value) return false
    if (!q) return true
    return [h.displayName, h.email, h.shopName, h.discordTag].some((v: any) => String(v || '').toLowerCase().includes(q))
  })
})
function fmtDateTime(d: any) {
  if (!d) return '-'
  return new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
async function loadSellerHistory() {
  historyLoading.value = true
  try {
    const res: any = await $fetch(api + '/api/admin/seller-history', { credentials: 'include' })
    sellerHistory.value = res.items || []
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.statusMessage || e?.data?.message || 'Historique indisponible')
  } finally {
    historyLoading.value = false
  }
}
function openSellerHistory() {
  sellerView.value = 'history'
  loadSellerHistory()
}
const sellerModal = ref<any | null>(null)
function openSellerModal(r: any) { sellerModal.value = r }
const showProductForm = ref(false)
// Taux plateforme par défaut (PLATFORM_COMMISSION_PERCENT côté serveur) : sert de repère
// quand un produit n'a pas de commission propre.
const defaultCommission = 25
const categories = ref<{slug:string;name:string}[]>([])
const sellers = ref<{slug:string;username:string}[]>([])

const productForm = reactive({
  commissionPercent: '' as any,
  title:'', shortDescription:'', description:'', installation:'',
  categorySlug:'', categories: [] as string[], sellerSlug:'', price:0, discountPercent:0, platform:"Garry's Mod", videoUrl:'',
  tags:'', thumbnail:'', isHidden:false
})
const editingId = ref<number | null>(null)
const platformPresets = ["Garry's Mod", 'Unreal Engine', 'FiveM', 'Nanos']
const platformCustom = ref(false)
watch(() => productForm.platform, (v) => {
  if (v === '__custom') { platformCustom.value = true; productForm.platform = '' }
})
const productMedia = ref<any[]>([])
const pendingMedia = ref<string[]>([])

const toastRef = ref<InstanceType<typeof ToastNotif> | null>(null)
const confirmRef = ref<InstanceType<typeof ConfirmModal> | null>(null)
const saving = ref(false)
const uploadPct = ref(-1) // progression de l'envoi du fichier produit (-1 = aucun envoi)
const prodOverlay = ref<HTMLElement | null>(null)
const prodCard = ref<HTMLElement | null>(null)

async function animateProdIn() {
  if (!prodOverlay.value || !prodCard.value) return
  let gsap: any
  try { const mod = await import('gsap'); gsap = mod.default } catch { return }
  gsap.set(prodOverlay.value, { opacity: 0 }); gsap.set(prodCard.value, { opacity: 0, scale: .92, y: 15 })
  gsap.to(prodOverlay.value, { opacity: 1, duration: .2, ease: 'power2.out' })
  gsap.to(prodCard.value, { opacity: 1, scale: 1, y: 0, duration: .3, ease: 'back.out(1.6)', delay: .05 })
}
function openProductForm() {
  editingId.value = null
  productMedia.value = []
  pendingMedia.value = []
  existingFile.value = null
  Object.assign(productForm, { title:'', shortDescription:'', description:'', installation:'', categorySlug:'', categories: [] as string[], sellerSlug:'', price:0, discountPercent:0, commissionPercent:'', platform:"Garry's Mod", videoUrl:'', tags:'', thumbnail:'', isHidden:false })
  uploadThumb.value = ''; removeFile()
  selectedTags.value = []; newTag.value = ''
  showProductForm.value = true
  nextTick(() => animateProdIn())
}
function editProduct(p: any) {
  editingId.value = p.id
  pendingMedia.value = []
  existingFile.value = null
  uploadFile.value = null; uploadFileName.value = ''; uploadFileSize.value = 0
  loadExistingFile(p.id)
  productMedia.value = (p.media || []).map((m: any) => ({ id: m.id, url: m.url, thumbnail: m.thumbnail }))
  Object.assign(productForm, {
    title: p.title || '',
    shortDescription: p.short_description || '',
    description: p.description || '',
    installation: p.installation || '',
    categorySlug: p.category_slug || '',
    categories: Array.isArray(p.categories) ? p.categories.map((c: any) => c.slug) : (p.category_slug ? [p.category_slug] : []),
    sellerSlug: p.seller_slug || '',
    price: Number(p.old_price || p.price || 0),
    discountPercent: Number(p.discount_percent || 0),
    platform: p.platform || "Garry's Mod",
    videoUrl: p.video_url || p.videoUrl || '',
    tags: (p.tags || []).join(', '),
    thumbnail: '',
    isHidden: Boolean(p.is_hidden),
    commissionPercent: p.commission_percent === null || p.commission_percent === undefined ? '' : Number(p.commission_percent)
  })
  selectedTags.value = p.tags || []
  newTag.value = ''
  uploadThumb.value = ''
  removeFile()
  showProductForm.value = true
  nextTick(() => animateProdIn())
}
async function removeMedia(mediaId: number) {
  if (!editingId.value) return
  try {
    await $fetch(api + '/api/admin/products/' + editingId.value + '/media/' + mediaId, { credentials: 'include', method: 'DELETE' })
    productMedia.value = productMedia.value.filter(m => m.id !== mediaId)
    toastRef.value?.show('success', 'Image retirée')
    loadProducts()
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.message || 'Erreur')
  }
}
function addMediaImage() {
  const input = document.createElement('input')
  input.type = 'file'; input.accept = 'image/png,image/jpeg,image/webp'
  input.onchange = async (e: any) => {
    const file = e.target?.files?.[0]
    if (!file) return
    if (file.size > 8*1024*1024) return toastRef.value?.show('error', 'Max 8 Mo')
    try {
      const compressed = await compressImage(file, 1600, 0.82)
      if (editingId.value) {
        // Mode édition : upload direct vers R2
        const b64 = String(compressed).split(',')[1] || ''
        const mime = String(compressed).match(/^data:([^;,]+)/)?.[1] || 'image/jpeg'
        let res: any = await $fetch(api + '/api/admin/products/' + editingId.value + '/upload-image', { credentials: 'include', method: 'POST', body: { data_base64: b64, mime } })
        // Filet : si la route R2 ne répond pas correctement (204 du fallback…), on passe par /media
        if (!res?.id) {
          res = await $fetch(api + '/api/admin/products/' + editingId.value + '/media', { credentials: 'include', method: 'POST', body: { url: String(compressed) } })
        }
        if (!res?.id) throw new Error("L'image n'a pas été enregistrée (route média indisponible)")
        productMedia.value.push({ id: res.id, url: res.url || String(compressed), thumbnail: res.url || String(compressed) })
        toastRef.value?.show('success', 'Image ajoutée')
        loadProducts()
      } else {
        // Mode création : mise en attente, upload après la création du produit
        pendingMedia.value.push(String(compressed))
        toastRef.value?.show('success', 'Image ajoutée (upload après création)')
      }
    } catch (err: any) {
      // On affiche la VRAIE cause (Nitro renvoie statusMessage, pas message)
      console.error('[admin] ajout image échoué:', err)
      toastRef.value?.show('error', err?.data?.statusMessage || err?.data?.message || err?.message || 'Erreur')
    }
  }
  input.click()
}
function closeProductForm() {
  // Fermeture = reset complet : aucune donnée ne persiste entre deux ouvertures
  showProductForm.value = false
  editingId.value = null
  productMedia.value = []
  pendingMedia.value = []
  existingFile.value = null
  Object.assign(productForm, { title:'', shortDescription:'', description:'', installation:'', categorySlug:'', categories: [] as string[], sellerSlug:'', price:0, discountPercent:0, commissionPercent:'', platform:"Garry's Mod", videoUrl:'', tags:'', thumbnail:'', isHidden:false })
  uploadThumb.value = ''; removeFile()
  selectedTags.value = []; newTag.value = ''
}

const uploadThumb = ref('')
const allTags = ref<string[]>([])
const selectedTags = ref<string[]>([])
const newTag = ref('')
const tagOpen = ref(false)
const thumbInput = ref<HTMLInputElement | null>(null)
function handleThumbUpload(e: any) {
  const file = e.target?.files?.[0] || e.dataTransfer?.files?.[0]
  if (!file) return
  if (file.size > 8*1024*1024) return toastRef.value?.show('error', 'Max 8 Mo')
  // Compressée dans le navigateur (max 1600 px) : un envoi de 8 Mo en base64 saturait le serveur (502)
  compressImage(file, 1600, 0.82).then((data) => {
    uploadThumb.value = data
    productForm.thumbnail = data
  }).catch(() => toastRef.value?.show('error', 'Image illisible'))
}
function removeThumb() { uploadThumb.value = ''; productForm.thumbnail = '' }

const newProductTag = ref('')
function toggleCat(slug: string) {
  const i = productForm.categories.indexOf(slug)
  if (i >= 0) productForm.categories.splice(i, 1)
  else productForm.categories.push(slug)
  // La première catégorie sélectionnée = catégorie principale
  productForm.categorySlug = productForm.categories[0] || ''
}
async function createProductTag() {
  const name = newProductTag.value.trim().toLowerCase()
  if (!name) return
  // Sélection immédiate dans le formulaire
  if (!selectedTags.value.includes(name)) {
    selectedTags.value.push(name)
    productForm.tags = selectedTags.value.join(', ')
  }
  newProductTag.value = ''
  // Création en base (idempotent) puis rafraîchit la liste des tags
  try { await $fetch(api + '/api/admin/tags', { credentials: 'include', method: 'POST', body: { name } }) } catch {}
  loadTags()
}
function toggleTag(t: string) {
  const idx = selectedTags.value.indexOf(t)
  if (idx > -1) selectedTags.value.splice(idx, 1)
  else selectedTags.value.push(t)
  productForm.tags = selectedTags.value.join(', ')
}
function removeTag(t: string) {
  selectedTags.value = selectedTags.value.filter(x => x !== t)
  productForm.tags = selectedTags.value.join(', ')
}

// ─── Product File Upload ──────────────────────────────
const uploadFile = ref<File | null>(null)
const uploadFileName = ref('')
const uploadFileSize = ref(0)
const fileInput = ref<HTMLInputElement | null>(null)
// Fichier ACTUELLEMENT lié au produit (édition) - un seul fichier par produit
const existingFile = ref<any | null>(null)
function handleFileUpload(e: any) {
  const file = e.target?.files?.[0] || e.dataTransfer?.files?.[0]
  if (!file) return
  uploadFile.value = file
  uploadFileName.value = file.name
  uploadFileSize.value = file.size
}
function removeFile() {
  uploadFile.value = null
  uploadFileName.value = ''
  uploadFileSize.value = 0
}
async function loadExistingFile(productId: number) {
  existingFile.value = null
  try {
    const res = await $fetch(api + '/api/admin/products/' + productId + '/files', { credentials: 'include' })
    existingFile.value = res.items?.[0] || null
  } catch { existingFile.value = null }
}
async function deleteExistingFile() {
  if (!existingFile.value) return
  try {
    await $fetch(api + '/api/admin/products/' + editingId.value + '/files/' + existingFile.value.id, { credentials: 'include', method: 'DELETE' })
    existingFile.value = null
    toastRef.value?.show('success', 'Fichier supprimé')
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.statusMessage || e?.data?.message || 'Suppression impossible')
  }
}
function formatSize(bytes: number) {
  if (!bytes) return ''
  if (bytes < 1024) return bytes + ' o'
  if (bytes < 1024*1024) return (bytes/1024).toFixed(1) + ' Ko'
  if (bytes < 1024*1024*1024) return (bytes/(1024*1024)).toFixed(1) + ' Mo'
  return (bytes/(1024*1024*1024)).toFixed(2) + ' Go'
}

async function saveProduct() {
  if (saving.value) return // anti double-clic (évite les doublons de fichiers)
  if (!productForm.title || productForm.price === '' || productForm.price === null || productForm.price === undefined) return toastRef.value?.show('error', 'Titre et prix requis')
  if (!htmlToText(productForm.description) || !htmlToText(productForm.installation)) return toastRef.value?.show('error', 'La description et le guide d\'installation sont requis')
  const isEdit = !!editingId.value
  // Rappel : pas de dossier zip (ni nouveau fichier, ni fichier déjà enregistré)
  if (!uploadFile.value && !existingFile.value) {
    const ok = window.confirm('⚠️ Aucun fichier (zip/rar/7z) n\'est joint à cet article.\n\nLes acheteurs n\'auront rien à télécharger.\n\nEnregistrer quand même ?')
    if (!ok) return
  }
  saving.value = true
  try {
    const payload = {
      ...productForm,
      tags: productForm.tags.split(',').map((t:string) => t.trim()).filter(Boolean),
      categories: productForm.categories,
      extraImages: pendingMedia.value,
    }
    const res = isEdit
      ? await $fetch(api + '/api/admin/products/' + editingId.value, { credentials: 'include', method:'PATCH', body: payload, timeout: 45000 })
      : await $fetch(api + '/api/admin/products', { credentials: 'include', method:'POST', body: payload, timeout: 45000 })

    // Upload fichier produit vers R2 si un fichier a été sélectionné
    const productId = res?.id || res?.productId || res?.product?.id || editingId.value
    if (uploadFile.value && productId) {
      // 1) Envoi direct navigateur → R2 (URL signée, avec progression) : ne passe ni par Cloudflare ni par le VPS
      const file = uploadFile.value
      uploadPct.value = 0
      let direct = false
      try {
        const init: any = await $fetch(api + '/api/admin/products/' + productId + '/upload-init', {
          credentials: 'include', method: 'POST',
          body: { filename: uploadFileName.value, type: file.type || 'application/octet-stream', size: file.size },
        })
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest()
          xhr.open('PUT', init.url)
          xhr.setRequestHeader('Content-Type', init.contentType)
          xhr.upload.onprogress = (ev) => { if (ev.lengthComputable) uploadPct.value = Math.round(ev.loaded / ev.total * 100) }
          xhr.onload = () => (xhr.status >= 200 && xhr.status < 300) ? resolve() : reject(new Error('R2 ' + xhr.status))
          xhr.onerror = () => reject(new Error('réseau/CORS'))
          xhr.send(file)
        })
        await $fetch(api + '/api/admin/products/' + productId + '/upload-complete', {
          credentials: 'include', method: 'POST', body: { filename: init.filename },
        })
        direct = true
      } catch (err) {
        console.warn('[admin] envoi direct impossible, repli par le serveur :', err)
      }
      if (direct) { /* terminé */ } else {
      // 2) Repli : envoi binaire par le serveur
      const res2 = await fetch(api + '/api/admin/products/' + productId + '/upload-stream?filename=' + encodeURIComponent(uploadFileName.value), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/octet-stream', 'X-File-Type': uploadFile.value.type || 'application/octet-stream' },
        body: uploadFile.value,
      })
      if (!res2.ok) {
        let msg = ''
        try { msg = (await res2.json())?.statusMessage || '' } catch { /* réponse non JSON (proxy) */ }
        throw new Error(msg || (res2.status === 502 || res2.status === 504 ? 'Le serveur n\'a pas répondu (fichier trop lourd ou serveur redémarré) - réessayez' : 'Envoi du fichier impossible (erreur ' + res2.status + ')'))
      }
      }
    }

    editingId.value = null
    showProductForm.value = false; loadProducts()
    existingFile.value = null
    toastRef.value?.show('success', isEdit ? 'Produit modifié' : ('Produit créé' + (uploadFile.value ? ' + fichier uploadé' : '')))
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.message || e?.message || 'Erreur')
  } finally {
    saving.value = false
    uploadPct.value = -1
  }
}

async function loadFormData() {
  try {
    // Catégories : API admin directe (PAS bootstrap - il est caché SWR et reste périmé)
    const catRes = await $fetch(api + '/api/admin/categories', { credentials: 'include' }).catch(() => ({ categories: [] }))
    categories.value = catRes.categories || []
    const b = await $fetch(api + '/api/bootstrap?full=1', { credentials: 'include' })
    // Vrais vendeurs depuis la DB (slug réel), fallback sur l'ancienne liste
    sellers.value = b.sellers?.length
      ? b.sellers.map((s: any) => ({ slug: s.slug, username: s.username }))
      : (b.collaborators?.map((n:string) => ({ slug: n.toLowerCase().replace(/\s+/g,'-'), username: n })) || [])
  } catch {}
}

async function loadProducts() {
  try {
    const res = await $fetch(api + '/api/admin/products', { credentials: 'include' })
    products.value = res.items || res.products || res
  } catch { products.value = [] }
}
async function deleteProduct(id: number) {
  const ok = await confirmRef.value?.ask({ title:'Supprimer le produit', message:'Cette action est irréversible.', confirmText:'Supprimer', danger:true })
  if (!ok) return
  try {
    const res: any = await $fetch(api + '/api/admin/products/' + id, { credentials: 'include', method: 'DELETE' })
    loadProducts()
    toastRef.value?.show('success', res?.soft ? 'Produit masqué (des ventes existent - historique conservé)' : 'Produit supprimé')
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.statusMessage || e?.data?.message || 'Impossible de supprimer le produit')
  }
}

// Suppression DÉFINITIVE d'un article masqué (refusée par le serveur s'il a déjà été acheté)
async function deleteProductForever(p: any) {
  const ok = await confirmRef.value?.ask({
    title: 'Supprimer définitivement',
    message: `« ${p.title} » sera effacé pour de bon : fiche, images, fichiers et avis. Cette action est irréversible. Un article déjà acheté ne peut pas être supprimé (il reste masqué pour ses acheteurs).`,
    confirmText: 'Supprimer définitivement',
    danger: true,
  })
  if (!ok) return
  try {
    const res: any = await $fetch(api + '/api/admin/products/' + p.id + '/permanent', { credentials: 'include', method: 'DELETE' })
    loadProducts()
    toastRef.value?.show('success', `Article supprimé définitivement (${res?.removedFiles || 0} fichier(s) effacé(s))`)
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.statusMessage || e?.data?.message || 'Suppression impossible', 6000)
  }
}

// ─── Users ─────────────────────────────────────────────
const users = ref<any[]>([])
const userRoleFilter = ref('all')
const userSearch = ref('')
const filteredUsers = computed(() => {
  const q = userSearch.value.trim().toLowerCase()
  return users.value.filter((u: any) => {
    if (userRoleFilter.value !== 'all' && u.role !== userRoleFilter.value) return false
    if (!q) return true
    const name = String(u.displayName || u.username || '').toLowerCase()
    const email = String(u.email || '').toLowerCase()
    return name.includes(q) || email.includes(q)
  })
})
async function loadUsers() {
  try {
    const res = await $fetch(api + '/api/admin/users', { credentials: 'include' })
    users.value = res.users || res
  } catch { users.value = [] }
}

// Commission plateforme : portée par le PRODUIT (voir le formulaire produit), plus par le vendeur.

// Révocation du rôle vendeur : le compte redevient client et ses produits sont masqués.
async function revokeSeller(u: any) {
  const ok = await confirmRef.value?.ask({
    title: 'Révoquer le rôle vendeur ?',
    message: `${u.displayName || u.email} redeviendra un simple client et TOUS ses produits seront masqués du catalogue. Les commandes passées ne sont pas touchées.`,
    confirmText: 'Révoquer',
  })
  if (!ok) return
  try {
    const res = await $fetch(api + `/api/admin/users/${u.id}/revoke-seller`, { method: 'POST', credentials: 'include' })
    u.role = 'customer'
    toastRef.value?.show('success', `Rôle vendeur révoqué - ${res.hiddenProducts || 0} produit(s) masqué(s)`)
    loadUsers()
    loadProducts()
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.statusMessage || e?.data?.message || 'Révocation impossible')
  }
}

// Fiche utilisateur : historique des achats, bannissement
const userModal = ref<any>(null)
const userPurchases = ref<any[]>([])
const userPurchasesLoading = ref(false)
const userPurchaseSearch = ref('')
const filteredPurchases = computed(() => {
  const q = userPurchaseSearch.value.trim().toLowerCase()
  return q ? userPurchases.value.filter((p: any) => String(p.title || '').toLowerCase().includes(q)) : userPurchases.value
})
async function openUser(u: any) {
  userModal.value = u
  userPurchaseSearch.value = ''
  userPurchases.value = []
  userPurchasesLoading.value = true
  try {
    const res = await $fetch(api + `/api/admin/users/${u.id}/purchases`, { credentials: 'include' })
    userPurchases.value = res.purchases || []
  } catch { userPurchases.value = [] }
  finally { userPurchasesLoading.value = false }
}
async function banUser(u: any) {
  const ok = await confirmRef.value?.ask({
    title: 'Bannir cet utilisateur ?',
    message: `${u.displayName || u.email} sera déconnecté immédiatement et ne pourra plus accéder à la plateforme tant que l'accès n'est pas rétabli.`,
    confirmText: 'Bannir',
  })
  if (!ok) return
  try {
    await $fetch(api + `/api/admin/users/${u.id}/ban`, { method: 'POST', credentials: 'include', body: {} })
    u.isBanned = true
    toastRef.value?.show('success', 'Utilisateur banni')
    loadUsers()
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.statusMessage || e?.data?.message || 'Bannissement impossible')
  }
}
async function unbanUser(u: any) {
  try {
    await $fetch(api + `/api/admin/users/${u.id}/unban`, { method: 'POST', credentials: 'include' })
    u.isBanned = false
    toastRef.value?.show('success', 'Accès rétabli')
    loadUsers()
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.statusMessage || e?.data?.message || 'Rétablissement impossible')
  }
}

// ─── Seller Requests ────────────────────────────────────
async function loadSellerRequests() {
  try {
    const res = await $fetch(api + '/api/admin/seller-requests', { credentials: 'include' })
    sellerRequests.value = res.items || []
    console.log('Seller requests loaded:', sellerRequests.value.length)
  } catch (e: any) {
    console.error('Seller requests error:', e?.data?.message || e?.message || e)
    sellerRequests.value = []
  }
}

async function approveSeller(id: number) {
  sellerModal.value = null
  try {
    await $fetch(api + '/api/admin/seller-requests/' + id + '/approve', { credentials: 'include', method: 'POST' })
    toastRef.value?.show('success', 'Vendeur approuvé ✓')
    loadSellerRequests()
    if (sellerView.value === 'history') loadSellerHistory()
    loadFormData() // met à jour le dropdown vendeur du formulaire produit
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.message || 'Erreur')
  }
}

async function rejectSeller(id: number) {
  sellerModal.value = null
  const confirmed = await confirmRef.value?.ask({ title: 'Refuser ce vendeur ?', message: 'Cette action est irréversible. Il pourra refaire une demande.', confirmText: 'Refuser', danger: true })
  if (!confirmed) return
  try {
    await $fetch(api + '/api/admin/seller-requests/' + id + '/reject', { credentials: 'include', method: 'POST' })
    toastRef.value?.show('info', 'Vendeur refusé')
    loadSellerRequests()
    if (sellerView.value === 'history') loadSellerHistory()
  } catch (e: any) {
    toastRef.value?.show('error', e?.data?.message || 'Erreur')
  }
}

// ─── Revenue (dashboard Stripe) ──────────────────────────
const revenue = ref<any>(null)
const revenueLoading = ref(false)
// Filtre vendeur : 'all' ou id du vendeur (dropdown)
const sellerFilter = ref<number | 'all'>('all')
// Onglets internes de la page Revenus + recherche transverse
const revTab = ref<'sales' | 'orders' | 'charges' | 'transfers' | 'payouts'>('sales')
const revSearch = ref('')

// Indicateurs financiers : mois + année au choix (0 = toute l'année)
const monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
const statsYear = ref(new Date().getFullYear())
const statsMonth = ref(new Date().getMonth() + 1)
const periodStats = ref<any>(null)
const statsLoading = ref(false)
const statsYears = computed(() => periodStats.value?.years?.length ? periodStats.value.years : [new Date().getFullYear()])
const isCurrentPeriod = computed(() => statsYear.value === new Date().getFullYear() && statsMonth.value === new Date().getMonth() + 1)
const periodLabel = computed(() => statsMonth.value ? monthNames[statsMonth.value - 1].toLowerCase() + ' ' + statsYear.value : 'l\'année ' + statsYear.value)
async function loadPeriodStats() {
  statsLoading.value = true
  try {
    periodStats.value = await $fetch(api + '/api/admin/revenue-stats', {
      credentials: 'include',
      query: { year: statsYear.value, month: statsMonth.value },
    })
  } catch (e: any) {
    toastRef.value?.show('error', e?.statusMessage || 'Impossible de charger les indicateurs')
  } finally {
    statsLoading.value = false
  }
}
function resetStatsPeriod() {
  statsYear.value = new Date().getFullYear()
  statsMonth.value = new Date().getMonth() + 1
}
watch([statsYear, statsMonth], loadPeriodStats)
function revMatch(...fields: any[]) {
  const q = revSearch.value.trim().toLowerCase()
  if (!q) return true
  return fields.some((f) => String(f ?? '').toLowerCase().includes(q))
}
// Filtres du journal : vendeur (en-tête), client, article, mois puis jour du mois
const revClient = ref('')
const revArticle = ref('')
const revMonth = ref('')
const revDay = ref('')
const pad2 = (n: number) => String(n).padStart(2, '0')
const currentMonthKey = (() => { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) })()
const monthLabel = computed(() => {
  const m = revenue.value?.monthStats?.month
  return m ? new Date(m + '-01T12:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : ''
})
const clientOptions = computed(() => [...new Set((revenue.value?.sales || []).map((s: any) => s.buyerName || s.buyerEmail).filter(Boolean))].sort() as string[])
const articleOptions = computed(() => [...new Set((revenue.value?.sales || []).map((s: any) => s.title).filter(Boolean))].sort() as string[])
const daysInRevMonth = computed(() => {
  if (!revMonth.value) return 31
  const [y, m] = revMonth.value.split('-').map(Number)
  return new Date(y, m, 0).getDate()
})
watch(revMonth, () => { revDay.value = '' })
// Le filtre vendeur n'est visible que dans le journal des ventes : on le remet à zéro ailleurs
watch(revTab, (t) => { if (t !== 'sales') sellerFilter.value = 'all' })
function resetSalesFilters() { revClient.value = ''; revArticle.value = ''; revMonth.value = ''; revDay.value = ''; sellerFilter.value = 'all' }
const invoiceUrl = (itemId: number, kind: string) => api + '/api/admin/invoices/' + itemId + '/' + kind
const zipBusy = ref(false)
// ZIP selon les filtres : un mois seul = toutes les ventes du mois (même anciennes), sinon les lignes affichées
async function downloadSalesZip() {
  if (zipBusy.value) return
  const rows = filteredSales.value
  const onlyMonth = !!revMonth.value && !revDay.value && !revClient.value && !revArticle.value && sellerFilter.value === 'all' && !revSearch.value.trim()
  if (!onlyMonth && !rows.length) {
    toastRef.value?.show('error', 'Aucune vente à télécharger avec ces filtres')
    return
  }
  zipBusy.value = true
  try {
    const blob = await $fetch<Blob>(api + '/api/admin/invoices/zip', {
      method: 'POST',
      credentials: 'include',
      body: onlyMonth ? { month: revMonth.value } : { ids: rows.map((r: any) => r.id) },
      responseType: 'blob',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'factures-' + (revMonth.value || 'selection') + '.zip'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
    toastRef.value?.show('success', 'Archive téléchargée')
  } catch (e: any) {
    toastRef.value?.show('error', e?.statusMessage || 'Aucune facture à télécharger pour ce filtre')
  } finally {
    zipBusy.value = false
  }
}
const filteredSales = computed(() => {
  const sales = revenue.value?.sales || []
  return sales.filter((s: any) => {
    if (sellerFilter.value !== 'all' && s.sellerId !== sellerFilter.value) return false
    if (revClient.value && (s.buyerName || s.buyerEmail) !== revClient.value) return false
    if (revArticle.value && s.title !== revArticle.value) return false
    if (revMonth.value) {
      const d = new Date(s.createdAt)
      if (d.getFullYear() + '-' + pad2(d.getMonth() + 1) !== revMonth.value) return false
      if (revDay.value && d.getDate() !== Number(revDay.value)) return false
    }
    return revMatch(s.title, s.buyerName, s.buyerEmail, s.sellerName, s.orderId, s.saleNumber, s.id, s.transferStatus)
  })
})
const salesTotals = computed(() => {
  const rows = filteredSales.value
  return {
    count: rows.length,
    gross: rows.reduce((s: number, r: any) => s + r.gross, 0),
    platformFee: rows.reduce((s: number, r: any) => s + r.platformFee, 0),
    sellerNet: rows.reduce((s: number, r: any) => s + r.sellerNet, 0),
  }
})
const filteredOrders = computed(() => {
  const orders = revenue.value?.orders || []
  return orders.filter((o: any) =>
    (sellerFilter.value === 'all' || (o.sellerIds || []).includes(sellerFilter.value)) &&
    revMatch(o.id, o.buyerName, o.buyerEmail, o.sellers)
  )
})
const filteredCharges = computed(() => {
  const charges = revenue.value?.charges || []
  if (sellerFilter.value === 'all') return charges
  return charges.filter((c: any) => c.sellerUserId === sellerFilter.value)
})

async function loadRevenue() {
  revenueLoading.value = true
  try {
    const res = await $fetch(api + '/api/admin/revenue', { credentials: 'include' })
    revenue.value = res
    loadPeriodStats()
  } catch (e: any) {
    revenue.value = null
    toastRef.value?.show('error', e?.data?.message || 'Erreur chargement revenus')
  } finally {
    revenueLoading.value = false
  }
}

function fmtMoney(v: any): string {
  const n = Number(v || 0)
  return n.toFixed(2).replace('.', ',') + ' €'
}

// ─── Featured ──────────────────────────────────────────
const featuredCollab = ref<{name:string;image:string}[]>([{name:'',image:''}])
const featuredComm = ref<{name:string;image:string}[]>([{name:'',image:''}])
const featPrompt = reactive({ show:false, group:'' as 'collab'|'comm', name:'' })
const savingFeatured = ref(false)

async function loadFeaturedData() {
  try {
    const b = await $fetch(api + '/api/bootstrap?full=1', { credentials: 'include' })
    const lc = b.landingConfig || []
    const collab = lc.find((c:any) => c.section_key === 'featured_collab')
    const comm = lc.find((c:any) => c.section_key === 'featured_comm')
    if (collab?.metadata?.items?.length) featuredCollab.value = collab.metadata.items
    if (comm?.metadata?.items?.length) featuredComm.value = comm.metadata.items
  } catch {}
}
function addFeat(group:'collab'|'comm') {
  featPrompt.show = true
  featPrompt.group = group
  featPrompt.name = ''
  nextTick(() => animateFeatIn())
}
function cancelFeat() {
  featPrompt.show = false
}
function confirmFeatName() {
  const name = featPrompt.name.trim()
  if (!name) return
  animateFeatOut()
  const fileInput = document.createElement('input')
  fileInput.type = 'file'; fileInput.accept = 'image/*'
  fileInput.onchange = async (e: any) => {
    const file = e.target.files?.[0]
    if (!file || file.size > 20*1024*1024) return toastRef.value?.show('error', 'Max 20 Mo')
    // Compress image to max 800px width to fit Vercel 4.5MB limit
    const compressed = await compressImage(file, 800, 0.7)
    const item = { name, image: compressed }
    if (featPrompt.group === 'collab') featuredCollab.value.push(item)
    else featuredComm.value.push(item)
  }
  fileInput.click()
}

const featOverlay = ref<HTMLElement | null>(null)
const featCard = ref<HTMLElement | null>(null)

function compressImage(file: File, maxW: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    // For GIFs, keep original to preserve animation
    if (file.type === 'image/gif') {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(file)
      return
    }
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      let w = img.width, h = img.height
      if (w > maxW) { h = h * maxW / w; w = maxW }
      canvas.width = w; canvas.height = h
      canvas.getContext('2d')!.drawImage(img, 0, 0, w, h)
      resolve(canvas.toDataURL('image/jpeg', quality))
    }
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })
}

async function animateFeatIn() {
  if (!featOverlay.value || !featCard.value) return
  let gsap: any
  try { const mod = await import('gsap'); gsap = mod.default } catch { return }
  gsap.set(featOverlay.value, { opacity: 0 })
  gsap.set(featCard.value, { opacity: 0, scale: .9, y: 20 })
  gsap.to(featOverlay.value, { opacity: 1, duration: .25, ease: 'power2.out' })
  gsap.to(featCard.value, { opacity: 1, scale: 1, y: 0, duration: .35, ease: 'back.out(1.7)', delay: .05 })
}
async function animateFeatOut() {
  featPrompt.show = false
}
function removeFeat(group:'collab'|'comm', i:number) {
  if (group === 'collab') featuredCollab.value.splice(i, 1)
  else featuredComm.value.splice(i, 1)
}
async function saveFeatured() {
  if (savingFeatured.value) return
  savingFeatured.value = true
  try {
    await $fetch(api + '/api/admin/landing-config/featured_collab', { credentials: 'include', method:'PATCH', body: { title:'Collaborateurs', metadata:{ items: featuredCollab.value.filter(i => i.name && i.image) } }, timeout: 30000 })
    await $fetch(api + '/api/admin/landing-config/featured_comm', { credentials: 'include', method:'PATCH', body: { title:'Communauté', metadata:{ items: featuredComm.value.filter(i => i.name && i.image) } }, timeout: 30000 })
    toastRef.value?.show('success', 'Mise en avant enregistrée')
  } catch (e: any) {
    const msg = e?.data?.message || e?.message || 'Erreur inconnue'
    toastRef.value?.show('error', msg)
    console.error('Save error:', e)
  } finally { savingFeatured.value = false }
}

// ─── Pages ─────────────────────────────────────────────
const editablePages = ref<any[]>([])

async function loadPages() {
  const keys = ['prestation', 'about', 'footer']
  for (const key of keys) {
    try {
      const res = await $fetch(api + '/api/page-content/' + key, { credentials: 'include' })
      const data = typeof res === 'string' ? { content: res } : res
      editablePages.value.push({
        key,
        label: key === 'prestation' ? 'Prestation' : key === 'about' ? 'À propos' : 'Footer',
        data,
        raw: JSON.stringify(data, null, 2),
        saved: false, saving: false, showPreview: false
      })
    } catch {
      editablePages.value.push({
        key, label: key === 'prestation' ? 'Prestation' : key === 'about' ? 'À propos' : 'Footer',
        data: {}, raw: '{}', saved: false, saving: false, showPreview: false
      })
    }
  }
}
async function savePage(page: typeof editablePages.value[0]) {
  if (page.saving) return
  page.saving = true
  try {
    // Parse the edited JSON and send back
    const parsed = JSON.parse(page.raw)
    await $fetch(api + '/api/page-content/' + page.key, { credentials: 'include', method:'PATCH', body: parsed })
    page.saved = true; setTimeout(() => page.saved = false, 2000)
  } catch (e: any) {
    toastRef.value?.show('error', e?.message || 'Erreur de sauvegarde')
  }
  finally { page.saving = false }
}

// ─── Finances (panel centralisé) ───────────────────────
const finances = ref<any>(null)
const finSplit = computed(() => {
  const t = finances.value?.totals
  if (!t) return []
  const rev = Number(t.revenue) || 0
  const parts = [
    { label: 'Commission GSA', value: Number(t.commissionGsa) || 0, color: '#8ea8ff' },
    { label: 'Frais Stripe', value: Number(t.stripeFees) || 0, color: '#8a8d95' },
    { label: 'Net encaissé vendeurs', value: (Number(t.netSeller) || 0) - (Number(t.stripeFees) || 0), color: '#4d4f56' },
  ]
  return parts.map(p => ({ ...p, pct: rev > 0 ? Math.max(0, p.value / rev * 100) : 0 }))
})
async function loadFinances() {
  try {
    finances.value = await $fetch(api + '/api/admin/finances', { credentials: 'include' })
  } catch { finances.value = null }
}

// ─── Factures ──────────────────────────────────────────
const invoices = ref<any[]>([])
async function loadInvoices() {
  try {
    const res = await $fetch(api + '/api/admin/invoices', { credentials: 'include' })
    invoices.value = res.invoices || []
  } catch { invoices.value = [] }
}

onMounted(() => { loadProducts(); loadUsers(); loadFormData(); loadFeaturedData(); loadAmbCodes(); loadSellerRequests(); loadTags(); loadCategories(); loadRevenue(); loadMaintenanceSettings() })
</script>

<style scoped>
.admin-page, .modal-overlay { --bg:#0e0f11; --bg-card:#151618; --bg-surface:#1b1c1f; --bg-elevated:#202125; --border:rgba(255,255,255,.08); --border-hover:rgba(255,255,255,.14); --text:#ececee; --text-secondary:#a3a6ad; --text-muted:#7e8189; --primary:#8ea8ff; --primary-glow:rgba(255,255,255,.07); --accent:#8ea8ff; --red:#ea9088; --green:#6fcf9f; font-family:'IBM Plex Sans','Inter',system-ui,sans-serif; }
.admin-page { display:flex; min-height:100vh; background:var(--bg); color:var(--text); }
.admin-sidebar { width:248px; flex-shrink:0; background:#121315; border-right:1px solid var(--border); display:flex; flex-direction:column; position:sticky; top:0; height:100vh; padding:20px 12px; }
.sidebar-brand { display:flex; align-items:center; gap:12px; padding:4px 8px 20px; }
.brand-icon { width:32px;height:32px;display:grid;place-items:center;background:var(--bg-surface);border:1px solid rgba(255,255,255,.14);border-radius:8px;color:var(--text);font-weight:600;font-size:15px;text-decoration:none; }
.sidebar-brand h1 { font-size:15px;font-weight:500; }
.badge { margin-left:auto;font-size:12px;color:var(--text-muted);font-weight:400; }
.sidebar-nav { flex:1; padding:0; display:flex; flex-direction:column; gap:2px; overflow-y:auto; }
.nav-btn { display:flex; align-items:center; gap:12px; min-height:36px; padding:0 12px; border-radius:8px; border:none; background:transparent; color:var(--text-secondary); font-size:14px; font-weight:400; cursor:pointer; transition:background-color .15s,color .15s; font-family:inherit; text-align:left; }
.nav-btn :deep(svg) { width:16px;height:16px;stroke-width:1.5;color:var(--text-muted); }
.nav-btn:hover { background:rgba(255,255,255,.04); color:var(--text); }
.nav-btn.active { background:var(--bg-surface); box-shadow:inset 0 0 0 1px rgba(255,255,255,.08); color:var(--text); }
.nav-btn.active :deep(svg) { color:var(--primary); }
.nav-btn:focus-visible,.btn-primary:focus-visible,.btn-ghost:focus-visible,.btn-action:focus-visible { outline:2px solid var(--primary); outline-offset:2px; }
.sidebar-footer { padding:12px 0 0; border-top:1px solid var(--border); display:grid; gap:2px; }
.side-status { display:flex;align-items:center;gap:8px;padding:8px 12px;color:var(--text-secondary);font-size:13px; }
.side-status i { width:6px;height:6px;border-radius:50%;background:var(--green); }
.side-status i.off { background:var(--red); }
.back-link { display:flex;align-items:center;min-height:36px;padding:0 12px;border-radius:8px;font-size:14px;color:var(--text-secondary);text-decoration:none;transition:background-color .15s,color .15s; }
.back-link:hover { background:rgba(255,255,255,.04);color:var(--text); }
.btn-logout { display:flex;align-items:center;min-height:36px;padding:0 12px;border-radius:8px;border:0;background:transparent;color:var(--text-secondary);font-size:14px;font-weight:400;cursor:pointer;text-align:left;transition:background-color .15s,color .15s; }
.btn-logout:hover { background:rgba(255,255,255,.04);color:var(--text); }
.admin-main { flex:1; padding:32px 40px 48px; min-width:0; }
.tab-content { max-width:1320px; }
.tab-header { display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:24px; }
.tab-header-actions { display:flex;align-items:center;gap:12px; }
.prod-filter-toggle { display:flex;align-items:center;gap:8px;font-size:14px;font-weight:400;color:var(--text-secondary);cursor:pointer;user-select:none; }
.prod-filter-toggle input { accent-color:var(--primary);cursor:pointer; }
.tab-header h2 { font-size:24px;line-height:32px;letter-spacing:-.02em;font-weight:500; }
.tab-desc { color:var(--text-secondary);font-size:14px;line-height:20px;margin:-12px 0 24px; }

.tab-actions { display:flex;align-items:center;gap:8px; }

/* ─── Buttons ─── */
.admin-btn { display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 16px;border-radius:10px;border:none;background:var(--text);color:#0e0f11;font-size:14px;font-weight:500;cursor:pointer;transition:background-color .15s;font-family:inherit; }
.admin-btn:hover { background:#fff; }
.admin-btn:focus-visible,.admin-btn-icon:focus-visible { outline:2px solid var(--primary);outline-offset:2px; }
.admin-btn-icon { width:40px;height:40px;display:grid;place-items:center;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:transparent;color:var(--text-secondary);cursor:pointer;transition:background-color .15s,color .15s;font-family:inherit; }
.admin-btn-icon:hover { background:rgba(255,255,255,.05);color:var(--text); }
.tab-badge { display:inline-flex;align-items:center;gap:8px;font-size:14px;color:var(--text); }
.tab-badge::before { content:"";width:6px;height:6px;border-radius:50%;background:#e3b565; }
/* Bascule En attente / Historique (onglet Vendeurs) */
.seg-switch { display:inline-flex;padding:3px;gap:2px;border:1px solid var(--border);border-radius:10px;background:var(--bg-surface); }
.seg-switch button { display:inline-flex;align-items:center;gap:7px;padding:6px 14px;border:0;border-radius:8px;background:transparent;color:var(--text-muted);font-size:13px;font-weight:600;cursor:pointer;transition:background .15s,color .15s; }
.seg-switch button.on { background:var(--bg-elevated);color:var(--text);box-shadow:0 1px 3px rgba(0,0,0,.35); }
.seg-count { min-width:18px;padding:1px 6px;border-radius:9px;background:#e3b565;color:#1a1305;font-size:11px;font-weight:800;text-align:center; }
.hist-toolbar { display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-bottom:14px; }
.hist-search { flex:1;min-width:220px;max-width:380px;padding:9px 12px;border:1px solid var(--border);border-radius:9px;background:var(--bg-surface);color:var(--text);font-size:13px; }
.hist-filters { display:flex;flex-wrap:wrap;gap:6px; }
.hist-filters button { padding:6px 11px;border:1px solid var(--border);border-radius:999px;background:transparent;color:var(--text-muted);font-size:12px;font-weight:600;cursor:pointer; }
.hist-filters button span { margin-left:4px;opacity:.7; }
.hist-filters button.on { border-color:#6d94ff;color:var(--text);background:rgba(109,148,255,.12); }
.hist-sub { color:var(--text-muted);font-size:11.5px; }
.hist-badge { display:inline-block;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:700; }
.hist-badge.approved { background:rgba(110,231,183,.14);color:#6ee7b7; }
.hist-badge.refused { background:rgba(248,113,113,.14);color:#f87171; }
.hist-badge.pending { background:rgba(227,181,101,.16);color:#e3b565; }
.hist-badge.none { background:rgba(148,163,184,.14);color:#94a3b8; }
.btn-primary {
  display:inline-flex;align-items:center;gap:8px;
  min-height:40px;padding:0 16px;border-radius:10px;border:none;
  background:var(--text);color:#0e0f11;font-size:14px;font-weight:500;
  cursor:pointer;transition:background-color .15s;font-family:inherit;
}
.btn-primary:hover { background:#fff; }
.btn-primary:active { background:#d9dade; }

.btn-ghost {
  min-height:40px;padding:0 16px;border-radius:10px;border:1px solid rgba(255,255,255,.12);
  background:transparent;color:var(--text);font-size:14px;
  font-weight:400;cursor:pointer;transition:background-color .15s;font-family:inherit;
}
.btn-ghost:hover { background:rgba(255,255,255,.05); }

.btn-cancel {
  min-height:40px;padding:0 16px;border-radius:10px;border:1px solid rgba(255,255,255,.12);
  background:transparent;color:var(--text);font-size:14px;
  font-weight:400;cursor:pointer;transition:background-color .15s;font-family:inherit;
}
.btn-cancel:hover { background:rgba(255,255,255,.05); }

.btn-action {
  width:32px;height:32px;border-radius:8px;border:1px solid transparent;
  background:transparent;color:var(--text-secondary);cursor:pointer;
  display:grid;place-items:center;transition:background-color .15s,color .15s;
}
.btn-action:hover { background:rgba(255,255,255,.06);color:var(--text); }
.btn-action.danger:hover { color:var(--red);background:rgba(234,144,136,.08); }

/* ─── Modals ─── */
.modal-overlay { position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:20px; }
.modal-header { display:flex;align-items:center;justify-content:space-between;padding:20px 24px 0; }
.modal-header h3 { font-size:16px;font-weight:500; }
.modal-close { width:30px;height:30px;border-radius:8px;border:none;background:rgba(255,255,255,0.04);color:var(--text-muted);cursor:pointer;display:grid;place-items:center;transition:all .2s; }
.modal-close:hover { background:rgba(255,255,255,0.08);color:var(--text); }
.modal-body { padding:16px 24px 20px; }
.modal-body p { font-size:.88rem;color:var(--text-secondary);line-height:1.5;margin:0; }
.modal-actions { display:flex;gap:8px;padding:0 24px 20px;justify-content:flex-end; }
.modal-actions .btn-ghost, .modal-actions .btn-cancel { font-size:.83rem;padding:9px 18px; }

/* Prompt card (featured name) */
.prompt-card { width:100%;max-width:360px;background:var(--bg-card);border:1px solid var(--border);border-radius:16px;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,.4); }
.prompt-card .field { display:grid;gap:5px; }
.prompt-card .field label { font-size:.78rem;font-weight:600;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.04em; }
.prompt-card .field input { padding:10px 14px;border-radius:10px;border:1px solid var(--border);background:var(--bg-surface);color:var(--text);font-size:.88rem;outline:none; }
.prompt-card .field input:focus { border-color:var(--primary);box-shadow:0 0 0 3px rgba(47,125,246,0.1); }

/* Form modal (product) */
.form-modal { width:100%;max-width:520px;background:var(--bg-card);border:1px solid var(--border);border-radius:16px;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,.4); }
.form-modal-lg { max-width:880px !important; }
.prod-modal .modal-body { max-height: min(72vh, 680px); overflow-y:auto; }
.prod-modal .modal-header { display:flex; align-items:flex-start; justify-content:space-between; padding:20px 24px; border-bottom:1px solid var(--border); background:var(--bg-surface); }
.prod-modal .modal-header h3 { margin:0; font-size:1.15rem; font-weight:800; }
.modal-sub { margin:4px 0 0; font-size:.78rem; color:var(--text-muted); }
.form-grid-2 { display:grid;grid-template-columns:1fr 1fr;gap:16px; }
@media(max-width:768px){.form-grid-2{grid-template-columns:1fr}}
.form-section { padding:18px 24px; }
.form-section + .form-section { border-top:1px solid var(--border); }
.form-section-title { display:flex; align-items:center; gap:8px; font-size:.78rem; font-weight:800; text-transform:uppercase; letter-spacing:.08em; color:var(--text-secondary); margin-bottom:14px; }
.form-section-title svg { color:var(--primary); }
.field-full { grid-column: 1 / -1; }
.price-fields .price-inner { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
.check-field { display:flex;align-items:center;gap:8px;font-size:.82rem;color:var(--text-secondary);cursor:pointer; }
.check-field input { width:16px;height:16px;accent-color:var(--primary); }
.modal-action-btns { display:flex;align-items:center;gap:10px;margin-left:auto; }
.form-body { display:grid;gap:14px; }
.form-row { display:grid;grid-template-columns:1fr 1fr;gap:12px; }
.form-body .field { display:grid;gap:5px; }
.form-body .field label { font-size:.78rem;font-weight:600;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.04em; }
.form-body .field input, .form-body .field textarea {
  padding:10px 14px;border-radius:10px;border:1px solid var(--border);
  background:var(--bg-surface);color:var(--text);font-size:.88rem;
  outline:none;transition:border-color .2s,box-shadow .2s;font-family:inherit;
}
.form-body .field input:focus, .form-body .field textarea:focus {
  border-color:var(--primary);box-shadow:0 0 0 3px rgba(47,125,246,0.1);
}
.form-body .field textarea { resize:vertical;min-height:70px; }
.form-body .field select {
  padding:10px 14px;border-radius:10px;border:1px solid var(--border);
  background:var(--bg-surface);color:var(--text);font-size:.88rem;
  outline:none;transition:border-color .2s;font-family:inherit;cursor:pointer;
  appearance:none;-webkit-appearance:none;
  background-image:url("data:image/svg+xml,%3Csvg width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23666' stroke-width='2'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 12px center;padding-right:32px;
}
.form-body .field select:focus { border-color:var(--primary);box-shadow:0 0 0 3px rgba(47,125,246,0.1); }

.thumb-zone {
  display:grid;place-items:center;gap:10px;padding:28px;border:2px dashed var(--border);
  border-radius:12px;cursor:pointer;transition:all .25s;text-align:center;
}
.thumb-zone:hover { border-color:var(--primary);background:rgba(47,125,246,0.03); }

/* File upload zone */
.file-zone {
  display:grid;place-items:center;gap:10px;padding:28px;border:2px dashed var(--border);
  border-radius:12px;cursor:pointer;transition:all .25s;text-align:center;background:var(--bg-surface);
}
.file-zone:hover { border-color:var(--green);background:rgba(110,231,183,0.03); }
.file-zone svg { color:var(--green); }
.file-zone span { font-size:.88rem;font-weight:600;color:var(--text); }
.file-zone small { font-size:.75rem;color:var(--text-muted); }
.file-preview {
  display:flex;align-items:center;gap:10px;padding:12px 16px;border-radius:10px;
  border:1px solid var(--border);background:var(--bg-surface);flex-wrap:wrap;
}
.file-remove { display:inline-flex;align-items:center;gap:6px;margin-left:auto;padding:6px 12px;border-radius:8px;border:1px solid rgba(220,38,38,.35);background:rgba(220,38,38,.07);color:#dc2626;font-size:.76rem;font-weight:700;cursor:pointer;font-family:inherit;transition:background .15s ease; }
.file-remove:hover { background:rgba(220,38,38,.15); }
.file-replace { display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:8px;border:1px solid rgba(47,125,246,.35);background:rgba(47,125,246,.08);color:var(--primary);font-size:.76rem;font-weight:700;cursor:pointer;font-family:inherit;transition:background .15s ease; }
.file-replace:hover { background:rgba(47,125,246,.16); }
.file-current-label { padding:3px 8px;border-radius:6px;background:rgba(110,231,183,.12);color:#22c55e;font-size:.7rem;font-weight:800;text-transform:uppercase;letter-spacing:.3px; }
.file-preview .file-name { flex:1;font-weight:600;font-size:.85rem;color:var(--text); }
.file-preview .file-size { color:var(--text-muted);font-size:.78rem; }
.thumb-zone svg { opacity:.4; }
.thumb-zone span { font-size:.85rem;color:var(--text-secondary);font-weight:600; }
.thumb-zone small { font-size:.75rem;color:var(--text-muted); }
.thumb-preview { position:relative;border-radius:10px;overflow:hidden;max-width:180px; }
.thumb-preview img { width:100%;display:block;border-radius:10px; }
.thumb-remove { position:absolute;top:6px;right:6px;width:28px;height:28px;border-radius:50%;border:none;background:rgba(0,0,0,0.5);color:#fff;cursor:pointer;display:grid;place-items:center; }
.thumb-remove:hover { background:rgba(248,113,113,0.8); }

/* Media gallery (édition produit) */
.media-grid { display:flex;flex-wrap:wrap;gap:8px; }
.media-item { position:relative;width:96px;aspect-ratio:16/9;height:auto;border-radius:8px;overflow:hidden;border:1px solid var(--border); }
.media-item img { width:100%;height:100%;object-fit:cover; }
.media-remove { position:absolute;top:3px;right:3px;width:20px;height:20px;border-radius:50%;border:none;background:rgba(0,0,0,0.55);color:#fff;cursor:pointer;display:grid;place-items:center; }
.media-remove:hover { background:rgba(248,113,113,0.9); }
.media-add { width:72px;height:72px;border-radius:8px;border:2px dashed var(--border);background:transparent;color:var(--text-muted);cursor:pointer;display:grid;place-items:center;transition:all .15s; }
.media-add:hover { border-color:var(--primary);color:var(--primary); }

.checkbox-row { display:flex;align-items:center;gap:10px;padding:12px 16px;border-radius:10px;background:rgba(255,255,255,0.02);border:1px solid var(--border);cursor:pointer;font-size:.85rem;color:var(--text-secondary); }
.checkbox-row input[type=checkbox] { width:18px;height:18px;accent-color:var(--primary);flex-shrink:0;cursor:pointer; }

/* ─── Table ─── */
.table-wrap { overflow-x:auto; border:1px solid var(--border); border-radius:14px; background:var(--bg-card); }
.admin-table { width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums; }
.clickable-row { cursor:pointer; transition:background .15s; }
.clickable-row:hover { background:rgba(255,255,255,.03); }

/* Modal détail demande vendeur */
.seller-detail-modal { width:100%;max-width:520px;background:var(--bg-card);border:1px solid var(--border);border-radius:16px;overflow:hidden;box-shadow:0 16px 40px rgba(0,0,0,.4); }
.seller-detail-head { display:flex;align-items:center;gap:14px;padding:20px 22px;border-bottom:1px solid var(--border);background:rgba(47,125,246,0.04); }
.seller-detail-avatar { width:52px;height:52px;min-width:52px;border-radius:50%;overflow:hidden;background:var(--bg-surface);display:grid;place-items:center;color:#fff;font-size:1.2rem;font-weight:800; }
.seller-detail-avatar img { width:100%;height:100%;object-fit:cover; }
.seller-detail-id { flex:1;min-width:0;display:grid;gap:2px; }
.seller-detail-id h3 { margin:0;font-size:1.05rem; }
.seller-detail-id span { color:var(--text-muted);font-size:.8rem;overflow:hidden;text-overflow:ellipsis; }
.seller-detail-grid { display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:20px 22px; }
.seller-detail-item { display:grid;gap:4px; }
.dd-label { font-size:.7rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.05em; }
.seller-detail-item strong { font-size:.9rem; }
.dd-discord { display:flex;align-items:center;gap:6px;color:#8b95f5; }
.dd-status.pending { color:var(--warning); }
.seller-detail-desc { padding:0 22px 20px; }
.seller-detail-desc p { margin:8px 0 0;color:var(--text-secondary);font-size:.88rem;line-height:1.65;white-space:pre-wrap;background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:14px;max-height:220px;overflow-y:auto; }
.seller-detail-actions { display:flex;gap:10px;padding:16px 22px;border-top:1px solid var(--border); }
.btn-accept { flex:1;display:flex;align-items:center;justify-content:center;gap:8px;padding:12px;border-radius:10px;border:none;background:var(--text);color:#0e0f11;font-size:.88rem;font-weight:700;cursor:pointer;transition:filter .2s;font-family:inherit; }
.btn-accept:hover { filter:brightness(1.1); }
.btn-refuse { flex:1;display:flex;align-items:center;justify-content:center;gap:8px;padding:12px;border-radius:10px;border:none;background:rgba(248,113,113,0.12);color:var(--red);font-size:.88rem;font-weight:700;cursor:pointer;transition:background .2s;font-family:inherit; }
.btn-refuse:hover { background:rgba(248,113,113,0.22); }
.admin-table th { text-align:left;padding:12px;font-weight:500;color:var(--text-muted);font-size:12px;border-bottom:1px solid var(--border); }
.admin-table td { padding:12px;border-bottom:1px solid rgba(255,255,255,.05);height:56px;vertical-align:middle; }
.admin-table th:first-child,.admin-table td:first-child { padding-left:20px; }
.admin-table th:last-child,.admin-table td:last-child { padding-right:20px; }
.admin-table tbody tr:last-child td { border-bottom:0; }
.buyer-cell { display:grid; gap:2px; }
.buyer-name { font-weight:500; }
.buyer-email { font-size:.75rem; color:var(--text-muted); }
.seller-cell { font-weight:600; }
.muted { color:var(--text-muted); }
.comm-edit { display:inline-flex; align-items:center; gap:6px; }
.comm-edit input { width:64px; padding:6px 8px; border-radius:8px; border:1px solid var(--border); background:var(--bg-surface); color:var(--text); font-size:.85rem; font-family:inherit; outline:none; }
.comm-edit input:focus { border-color:var(--primary); }
.comm-pct { font-size:.8rem; color:var(--text-muted); }
.admin-table tr { transition:background .15s; }
.admin-table tr:hover td { background:rgba(255,255,255,.025); }
.thumb { width:40px;height:40px;border-radius:8px;object-fit:cover;background:var(--bg-surface); }
.badge-cat { display:inline-block;padding:2px 8px;border-radius:6px;background:rgba(255,255,255,.06);color:var(--text);font-size:13px;font-weight:400; }
.badge-comm { display:inline-block;padding:2px 8px;border-radius:6px;background:rgba(142,168,255,.12);color:var(--primary);font-size:13px;font-weight:500;white-space:nowrap; }
.badge-hidden { display:inline-block;margin-left:8px;padding:2px 8px;border-radius:6px;background:rgba(255,255,255,.06);color:var(--text-secondary);font-size:12px;font-weight:400; }
.badge-comm.is-default { background:rgba(255,255,255,.06);color:var(--text-secondary);font-weight:400; }
.field-hint { display:block;margin-top:5px;font-size:.72rem;line-height:1.45;color:var(--text-muted); }
.price-cell { font-weight:400;color:var(--text);font-size:14px; }
.actions { white-space:nowrap; }
.admin-table td.actions { display:table-cell; }
.actions > .btn-action { display:inline-grid;vertical-align:middle;margin-right:4px; }
.actions > .btn-action:last-child { margin-right:0; }
.role-badge { font-size:13px;padding:2px 8px;border-radius:6px;font-weight:400;background:rgba(255,255,255,.06);color:var(--text); }
.role-badge.admin { background:rgba(167,145,255,.14);color:#cdbfff; }
.role-badge.seller { background:rgba(142,168,255,.12);color:var(--primary); }
.role-badge.user { background:rgba(255,255,255,.06);color:var(--text); }
.empty-tab { text-align:center;padding:56px;color:var(--text-muted);font-size:14px; }

/* ─── Featured ─── */
.featured-groups { display:grid;gap:24px;margin-bottom:24px; }
.group-card { background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius-lg);padding:24px; }
.group-header { margin-bottom:16px; }
.group-header h3 { font-size:1rem;font-weight:700;padding-bottom:12px;border-bottom:1px solid var(--border); }
.group-grid { display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px; }
.fitem { position:relative;border-radius:12px;overflow:hidden;border:1px solid var(--border); }
.fpreview { aspect-ratio:1; }
.fpreview img { width:100%;height:100%;object-fit:cover; }
.fnopreview { aspect-ratio:1;display:grid;place-items:center;gap:8px;background:var(--bg-surface);color:var(--text-muted);font-size:.72rem;text-align:center;padding:10px; }
.fnopreview svg { opacity:.4; }
.fname { position:absolute;bottom:0;left:0;right:0;padding:8px 10px;background:linear-gradient(transparent,rgba(0,0,0,0.85));font-size:.8rem;font-weight:600;color:#fff; }
.fremove { position:absolute;top:6px;right:6px;width:26px;height:26px;border-radius:50%;border:none;background:rgba(0,0,0,0.5);color:#fff;cursor:pointer;display:grid;place-items:center;transition:all .2s; }
.fremove:hover { background:rgba(248,113,113,0.8); }
.fadd { display:grid;place-items:center;gap:6px;aspect-ratio:1;border:2px dashed var(--border);border-radius:12px;color:var(--text-muted);font-size:.75rem;cursor:pointer;transition:all .25s;font-weight:600; }
.fadd:hover { border-color:var(--primary);color:var(--primary);background:rgba(47,125,246,0.03); }
.fadd svg { transition:transform .25s; }
.fadd:hover svg { transform:rotate(90deg); }

/* ─── Page editors ─── */
.page-editors { display:grid;gap:20px; }
.editor-card { background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius-lg);padding:24px; }
.editor-header { margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px; }
.editor-header h3 { font-size:1rem;font-weight:700; }
.editor-actions { display:flex;align-items:center;gap:8px;flex-wrap:wrap; }
.btn-sm { padding:7px 14px !important;font-size:.78rem !important;border-radius:8px !important; }
.editor-layout { }
.editor-textarea { width:100%;padding:14px;border-radius:10px;border:1px solid var(--border);background:var(--bg-surface);color:var(--text);font-size:.85rem;font-family:'SF Mono',monospace;resize:vertical;outline:none;min-height:200px;transition:border-color .2s; }
.editor-textarea:focus { border-color:var(--primary);box-shadow:0 0 0 3px rgba(47,125,246,0.1); }
.preview-json { padding:16px;background:#060a10;color:#a0b0c8;font-family:'SF Mono',monospace;font-size:.82rem;line-height:1.6;white-space:pre-wrap;overflow-x:auto;max-height:400px;overflow-y:auto; }
.preview-wrap { border-radius:10px;overflow:hidden;border:1px solid var(--border); }
.preview-frame { width:100%;height:400px;border:none;background:#0a0e14;display:block; }
.saved-msg { font-size:.82rem;color:var(--green);font-weight:600;display:inline-flex;align-items:center;gap:4px; }

.spinner { display:inline-block;width:16px;height:16px;border:2px solid rgba(0,0,0,.2);border-top-color:#0e0f11;border-radius:50%;animation:spin .6s linear infinite; }
@keyframes spin { to { transform:rotate(360deg); } }
.btn-primary:disabled { opacity:.6;cursor:not-allowed; }
.tag-selector { display:grid;gap:8px; }
.tag-dropdown { position:relative; }
.tag-trigger { display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:8px;border:1px solid var(--border);background:var(--bg-surface);cursor:pointer;transition:border-color .2s;font-size:.85rem; }
.tag-trigger:hover { border-color:var(--border-hover); }
.tag-trigger .ph { color:var(--text-muted); }
.tag-trigger svg { margin-left:auto;transition:transform .2s;flex-shrink:0; }
.tag-trigger svg.open { transform:rotate(180deg); }
.tag-menu { position:absolute;top:calc(100% + 4px);left:0;right:0;z-index:50;display:flex;flex-wrap:wrap;gap:2px;padding:8px;border-radius:8px;border:1px solid var(--border);background:var(--bg-card);box-shadow:0 8px 24px rgba(0,0,0,0.2);max-height:160px;overflow-y:auto; }
.tag-opt { display:flex;align-items:center;gap:5px;padding:5px 10px;border-radius:4px;font-size:.78rem;cursor:pointer;transition:all .1s;white-space:nowrap;flex:0 0 calc(50% - 2px);box-sizing:border-box; }
.tag-opt:hover { background:rgba(255,255,255,0.04); }
.tag-opt.checked { background:rgba(47,125,246,0.1);color:var(--primary);font-weight:600; }
.cat-multi { display:flex;flex-wrap:wrap;gap:8px; }
.cat-chip { padding:8px 14px;border-radius:8px;border:1px solid var(--border);background:var(--bg-surface);color:var(--text-secondary);font-size:.82rem;font-weight:600;cursor:pointer;transition:all .15s;font-family:inherit; }
.cat-chip:hover { border-color:var(--primary); }
.cat-chip.on { background:rgba(47,125,246,0.12);border-color:var(--primary);color:var(--primary);font-weight:700; }
.tag-create { display:flex; gap:6px; padding:8px 10px; border-top:1px solid var(--border); flex:0 0 100%; }
.tag-create input { flex:1; min-width:0; padding:7px 10px; border-radius:8px; border:1px solid var(--border); background:var(--input-bg); color:var(--foreground); font-size:.8rem; }
.tag-create button { width:30px; border-radius:8px; border:none; background:var(--primary); color:#fff; font-weight:800; cursor:pointer; }
.tag-opt input { display:none; }
.tag-empty { padding:12px;text-align:center;font-size:.78rem;color:var(--text-muted);width:100%; }
.tag-pills { display:flex;flex-wrap:wrap;gap:4px;margin-top:6px; }
.tag-pill { display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:4px;background:rgba(47,125,246,0.12);font-size:.75rem;font-weight:600; }
.tag-pill button { display:grid;place-items:center;width:14px;height:14px;border:none;background:none;color:var(--text-muted);cursor:pointer;padding:0;border-radius:3px; }
.tag-add-input { padding:9px 12px;border-radius:6px;border:1px solid var(--border);background:var(--bg-surface);color:var(--text);font-size:.8rem;outline:none;font-family:inherit; }
.tag-add-input:focus { border-color:var(--primary); }
.tag-badge { display:inline-block;padding:2px 8px;border-radius:6px;background:rgba(255,255,255,.06);color:var(--text);font:400 13px 'IBM Plex Mono',ui-monospace,Consolas,monospace; }

/* ─── Indicateurs du mois, filtres, factures ─── */
.month-stats-wrap { margin-bottom:16px; }
.stats-period { display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px; }
.stats-title { font-size:16px;font-weight:500;margin:0; }
.stats-controls { display:flex;flex-wrap:wrap;align-items:center;gap:8px; }
.month-stats.loading { opacity:.55;transition:opacity .15s; }
.month-stats { display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px; }
.month-stat { display:flex;flex-direction:column;gap:8px;padding:20px;border:1px solid var(--border);border-radius:14px;background:var(--bg-card); }
.month-stat.accent .rev-card-val { color:var(--primary); }
.rev-filters { display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:16px; }
.inv-date { display:flex;align-items:center;gap:8px;min-height:40px;padding:0 12px;border:1px solid rgba(255,255,255,.1);border-radius:10px;background:var(--bg-card);color:var(--text-secondary);font-size:14px; }
.inv-date input,.inv-date select { border:0;background:transparent;color:var(--text);font:inherit;outline:none;color-scheme:dark; }
.inv-chip { min-height:40px;padding:0 14px;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:transparent;color:var(--text-secondary);font-size:14px;cursor:pointer;font-family:inherit;transition:background-color .15s,color .15s; }
.inv-chip:hover { background:rgba(255,255,255,.05);color:var(--text); }
.rev-zip { margin-left:auto;text-decoration:none; }
.inv-all { display:inline-grid;vertical-align:middle;margin-left:4px;border-color:rgba(255,255,255,.12); }
.inv-pill { display:inline-block;margin-right:4px;padding:3px 8px;border-radius:6px;background:rgba(255,255,255,.06);color:var(--text);font-size:12px;text-decoration:none;transition:background-color .15s; }
.inv-pill:hover { background:rgba(142,168,255,.18);color:var(--primary); }
.role-badge.banned { margin-left:6px;background:rgba(234,144,136,.14);color:var(--red); }
.user-modal { max-width:620px;max-height:90vh;overflow-y:auto; }
.u-search { display:flex;align-items:center;gap:8px;min-height:40px;margin:8px 0 12px;padding:0 12px;border:1px solid rgba(255,255,255,.1);border-radius:10px;background:var(--bg-surface);color:var(--text-muted); }
.u-search input { flex:1;min-width:0;border:0;background:transparent;color:var(--text);font:inherit;font-size:14px;outline:none; }
.u-scroll { max-height:260px;overflow-y:auto;border-top:1px solid var(--border); }
.u-scroll thead th { position:sticky;top:0;background:var(--bg-card);z-index:1; }
.u-purchases { padding:0 22px 16px; }
.u-purchases .admin-table th:first-child,.u-purchases .admin-table td:first-child { padding-left:0; }
.u-purchases .admin-table td { height:44px; }
.ban-state { color:var(--red); }
.ban-btn:hover { color:var(--red); }

/* ─── Revenus ─── */
.rev-mode-badge { display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:400;color:var(--text-secondary); }.rev-mode-badge::before { content:"";width:6px;height:6px;border-radius:50%;background:#e3b565; }.rev-mode-badge.live::before { background:var(--green); }.rev-filter { min-height:40px;padding:0 12px;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:var(--bg-card);color:var(--text);font-size:14px;font-weight:400;font-family:inherit;outline:none;cursor:pointer; }
.rev-filter:focus { border-color:var(--primary); }
.user-search { padding:8px 12px;border-radius:10px;border:1px solid var(--border);background:var(--bg-surface);color:var(--text);font-size:.82rem;font-family:inherit;outline:none;width:200px; }
.user-search:focus { border-color:var(--primary); }
.rev-account { display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:16px;padding:10px 14px;border-radius:10px;background:var(--bg-surface);border:1px solid var(--border);font-size:.8rem; }
.rev-account-id { font-family:ui-monospace,Consolas,monospace;color:var(--text-secondary); }
.rev-account-email { color:var(--text-muted); }
.rev-loading { padding:40px;text-align:center;color:var(--text-muted);font-size:.9rem; }
.rev-loading.error { color:var(--red); }
.rev-cards { display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:24px; }
.rev-card { display:grid;gap:8px;padding:20px;border-radius:14px;background:var(--bg-card);border:1px solid var(--border); }
.rev-card.highlight { background:var(--bg-card);border-color:var(--border); }
.rev-card.highlight .rev-card-val { color:var(--primary); }
.rev-card-label { font-size:14px;font-weight:400;color:var(--text-secondary); }
.rev-card-val { font-size:24px;line-height:32px;font-weight:500;letter-spacing:-.02em;color:var(--text);font-variant-numeric:tabular-nums; }
.rev-card-val.muted { color:var(--text-secondary); }
.rev-card-sub { font-size:13px;color:var(--text-muted); }
.rev-section-title { font-size:16px;font-weight:500;margin:24px 0 12px; }


.rev-subtabs { display:inline-flex;flex-wrap:wrap;align-items:center;gap:2px;margin:24px 0 16px;padding:3px;border:1px solid var(--border);border-radius:10px;background:var(--bg-card); }
.rev-subtab { display:flex;align-items:center;gap:8px;min-height:34px;padding:0 14px;border-radius:8px;border:0;background:transparent;color:var(--text-secondary);font-size:14px;font-weight:400;cursor:pointer;transition:background-color .15s,color .15s;font-family:inherit; }
.rev-subtab:hover { background:rgba(255,255,255,.04);color:var(--text); }
.rev-subtab.active { background:#202125;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);color:var(--text); }
.rev-subtab-count { font-size:12px;color:var(--text-muted);font-variant-numeric:tabular-nums; }
.rev-subtab.active .rev-subtab-count { background:none;color:var(--text-secondary); }
.rev-search { display:flex;align-items:center;gap:7px;margin-left:auto;padding:6px 12px;border-radius:8px;border:1px solid var(--border);background:var(--bg-surface);color:var(--text-muted);min-width:280px; }
.rev-search input { flex:1;border:0;background:transparent;color:var(--text);font-size:.82rem;outline:none;font-family:inherit; }
.admin-table tfoot td { border-top:2px solid var(--border);font-size:.84rem;padding-top:10px; }
.rev-status { display:inline-block;padding:2px 8px;border-radius:6px;font-size:13px;font-weight:400;text-transform:capitalize;background:rgba(255,255,255,.06); }
.rev-status.succeeded, .rev-status.paid { color:#8fdcb4; }
.rev-status.pending { color:#e3b565; }
.rev-status.failed { color:var(--red); }
.mono { font-family:ui-monospace,Consolas,monospace;font-size:.74rem; }
.maintenance-admin-grid { display:grid;grid-template-columns:minmax(300px,.9fr) minmax(340px,1.1fr);gap:18px;align-items:stretch; }
.maintenance-controls { align-self:start; }
.maintenance-switch-row { display:flex;align-items:center;justify-content:space-between;gap:18px;padding-bottom:20px;border-bottom:1px solid var(--border); }
.maintenance-switch-row h3 { margin:0 0 6px;font-size:1rem; }
.maintenance-switch-row p { max-width:330px;margin:0;color:var(--text-muted);font-size:.82rem;line-height:1.55; }
.maintenance-switch { min-width:76px;display:flex;align-items:center;justify-content:space-between;gap:9px;padding:5px 10px 5px 5px;border:1px solid var(--border);border-radius:999px;background:var(--bg-surface);color:var(--text-muted);cursor:pointer;font-weight:800;font-size:.7rem; }
.maintenance-switch span { width:25px;height:25px;border-radius:50%;background:#687386;transition:all .2s; }
.maintenance-switch.enabled { border-color:rgba(248,113,113,.35);background:rgba(248,113,113,.08);color:#fca5a5; }
.maintenance-switch.enabled span { background:#f87171;box-shadow:0 0 12px rgba(248,113,113,.4); }
.maintenance-switch:disabled { opacity:.55;cursor:wait; }
.maintenance-message-field { display:grid;gap:8px;margin-top:20px; }
.maintenance-message-field label { font-size:.82rem;font-weight:700; }
.maintenance-message-field textarea { width:100%;padding:12px;border:1px solid var(--border);border-radius:9px;background:var(--bg-surface);color:var(--text);font:inherit;line-height:1.55;resize:vertical;outline:none; }
.maintenance-message-field textarea:focus { border-color:var(--primary); }
.maintenance-message-field small { text-align:right;color:var(--text-muted);font-size:.72rem; }
.maintenance-admin-note { display:flex;gap:8px;margin-top:16px;padding:12px;border-radius:10px;background:var(--bg-surface);color:var(--text-secondary);font-size:13px;line-height:1.5; }
.maintenance-admin-note span { flex:none;color:var(--primary); }
.maintenance-save { margin-top:20px; }
.maintenance-saved { display:inline-block;margin:0 0 0 12px;color:var(--green);font-size:.78rem;font-weight:700; }
.maintenance-state { display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid var(--border);border-radius:999px;color:var(--text-muted);font-size:.72rem;font-weight:700;white-space:nowrap; }
.maintenance-state i,.preview-dot { width:7px;height:7px;border-radius:50%;background:#6ee7b7; }
.maintenance-state.active { border-color:rgba(248,113,113,.28);color:#fca5a5;background:rgba(248,113,113,.06); }
.maintenance-state.active i { background:#f87171;box-shadow:0 0 10px #f87171; }
.maintenance-preview-card { overflow:hidden;border:1px solid var(--border);border-radius:var(--radius-lg);background:#080b11; }
.maintenance-preview-heading { display:flex;align-items:center;gap:8px;padding:13px 16px;border-bottom:1px solid rgba(255,255,255,.08);color:#aab5c5;font-size:.7rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase; }
.maintenance-preview { position:relative;min-height:420px;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:30px;text-align:center;color:#f4f7fb;background:radial-gradient(ellipse at 75% 45%,rgba(66,91,190,.22),transparent 44%),#080b11; }
.maintenance-preview-mark { z-index:1;width:44px;height:44px;display:grid;place-items:center;margin-bottom:18px;border:1px solid rgba(255,255,255,.18);border-radius:13px;background:linear-gradient(145deg,rgba(109,148,255,.3),rgba(109,148,255,.05));color:#c6d1ff;font-size:22px;font-weight:900; }
.maintenance-preview-label { z-index:1;color:#9aaeff;font-size:.6rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase; }
.maintenance-preview h3 { z-index:1;margin:12px 0;font-size:clamp(1.45rem,3vw,2rem);line-height:1.08;letter-spacing:-.05em; }
.maintenance-preview h3 span { color:#a9baff; }
.maintenance-preview p { z-index:1;max-width:370px;margin:0;color:#aab5c5;font-size:.8rem;line-height:1.65;overflow-wrap:anywhere; }
.maintenance-preview-status { z-index:1;display:inline-flex;align-items:center;gap:8px;margin-top:20px;padding:8px 12px;border:1px solid rgba(110,231,183,.18);border-radius:999px;color:#a9e8ce;font-size:.69rem; }
.maintenance-preview-status i { width:7px;height:7px;border-radius:50%;background:#6ee7b7;box-shadow:0 0 10px #6ee7b7; }
.preview-orbit { position:absolute;width:240px;height:240px;border:1px solid rgba(143,158,232,.11);border-radius:50%; }
.orbit-a { right:-30px;top:-110px; }.orbit-b { right:-65px;top:-145px;width:310px;height:310px;border-style:dashed; }
@media(max-width:850px) { .maintenance-admin-grid { grid-template-columns:1fr; } }
.theme-card { display:grid; gap:16px; max-width:720px; }
.theme-card h3 { margin:0; font-size:1.05rem; }
.theme-note { margin:0; color:var(--text-muted); font-size:.85rem; }
.theme-options { display:grid; gap:10px; }
.theme-option { display:grid; grid-template-columns:20px 1fr; column-gap:12px; row-gap:2px; align-items:center; padding:14px 16px; border-radius:12px; border:1px solid var(--border); background:var(--bg-card); cursor:pointer; transition:border-color .15s, background-color .15s; }
.theme-option:hover { border-color:var(--border-hover); }
.theme-option.selected { border-color:var(--primary); background:var(--primary-glow); }
.theme-option input { grid-row:1 / span 2; accent-color:var(--primary); }
.theme-option strong { font-size:.95rem; }
.theme-option span { grid-column:2; color:var(--text-secondary); font-size:.82rem; }
.launch-card { margin-top:18px;padding:16px;border-radius:12px;border:1px solid var(--border);background:var(--bg-surface); }
.launch-fields { display:grid;gap:12px;margin-top:14px; }
.launch-row { display:grid;grid-template-columns:1fr 150px;gap:12px; }
.launch-row .field { display:grid;gap:8px;margin:0; }
.launch-row .field label { font-size:.82rem;font-weight:700;color:var(--text); }
.launch-row .field input { width:100%;box-sizing:border-box;height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--border-hover);background:var(--bg);color:var(--text);font:inherit;font-size:.9rem;outline:none;color-scheme:dark;transition:border-color .15s,box-shadow .15s; }
.launch-row .field input:focus { border-color:var(--primary);box-shadow:0 0 0 3px rgba(47,125,246,0.12); }
.launch-row .field input::-webkit-calendar-picker-indicator { cursor:pointer;opacity:.7; }
.launch-presets { display:flex;flex-wrap:wrap;gap:8px; }
.launch-presets button { padding:7px 12px;border-radius:999px;border:1px solid var(--border-hover);background:transparent;color:var(--text);font-size:.8rem;font-weight:600;cursor:pointer; }
.launch-presets button:hover { background:var(--bg-elevated); }
.launch-fields small { color:var(--text-secondary);font-size:.8rem;line-height:1.5; }
.btn-action.btn-forever { background:rgba(248,113,113,.12);border-color:rgba(248,113,113,.45); }
.btn-action.btn-forever:hover { background:rgba(248,113,113,.22); }
</style>
