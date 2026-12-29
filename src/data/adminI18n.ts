import { BlogCategory, Locale } from '../types/calcomp';

export interface AdminCopy {
  navBlog: string;
  navAdmin: string;
  accountBtn: string;
  adminAccessBtn: string;
  suspendedBannerTitle: string;
  suspendedBannerBody: string;
  suspendedContactBtn: string;
  suspendedPayBtn: string;
  blog: {
    heading: string;
    subheading: string;
    meta: string;
    allCategories: string;
    readMore: string;
    readMinutes: string;
    emptyState: string;
    closeArticle: string;
    categories: Record<BlogCategory, string>;
  };
  auth: {
    tabSignIn: string;
    tabRegister: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    passwordTooShort: string;
    wrongCredentials: string;
    emailExists: string;
    ownerQuickBtn: string;
    ownerNote: string;
    memberStatusLabel: string;
    statusActive: string;
    statusPastDue: string;
    statusSuspended: string;
    suspendedNotice: string;
    restorePaymentBtn: string;
    openAdminBtn: string;
    roleAdmin: string;
    roleMember: string;
    planLabel: string;
  };
  admin: {
    title: string;
    subtitle: string;
    internalBadge: string;
    close: string;
    tabs: {
      overview: string;
      members: string;
      blog: string;
      playbook: string;
      audit: string;
    };
    kpis: {
      totalMembers: string;
      activePro: string;
      mrr: string;
      suspendedPastDue: string;
      publishedPosts: string;
    };
    charts: {
      memberGrowth: string;
      revenueGrowth: string;
      avgWorkouts: string;
      injurySplit: string;
      totalSeries: string;
      proSeries: string;
      mrrSeries: string;
      churnSeries: string;
      workoutsSeries: string;
    };
    autoBilling: {
      title: string;
      desc: string;
      enabledLabel: string;
      graceDaysLabel: string;
      runNowBtn: string;
      resultNone: string;
      resultSuspended: string;
    };
    members: {
      searchPlaceholder: string;
      exportCsv: string;
      addMember: string;
      allFilter: string;
      activeFilter: string;
      pastDueFilter: string;
      suspendedFilter: string;
      colMember: string;
      colPlan: string;
      colStatus: string;
      colBilling: string;
      colWorkouts: string;
      colNextBill: string;
      colActions: string;
      btnProgress: string;
      btnSuspend: string;
      btnReactivate: string;
      btnMarkPaid: string;
      btnMarkOverdue: string;
      btnTogglePlan: string;
      addTitle: string;
      nameLabel: string;
      emailLabel: string;
      planLabel: string;
      saveBtn: string;
      cancelBtn: string;
      progressTitle: string;
      weightTrend: string;
      workoutTrend: string;
      strengthTrend: string;
      pushupsLabel: string;
      squatsLabel: string;
      plankLabel: string;
      readinessLabel: string;
      streakLabel: string;
      injuriesLabel: string;
      none: string;
      manualSuspendReason: string;
    };
    cms: {
      newPost: string;
      editPost: string;
      allPosts: string;
      published: string;
      draft: string;
      titleLabel: string;
      categoryLabel: string;
      localeLabel: string;
      allLocales: string;
      authorLabel: string;
      readMinLabel: string;
      coverLabel: string;
      excerptLabel: string;
      bodyLabel: string;
      bodyHint: string;
      savePost: string;
      cancel: string;
      publishBtn: string;
      unpublishBtn: string;
      deleteBtn: string;
      editBtn: string;
      savedNotice: string;
    };
    playbook: {
      heading: string;
      notice: string;
      aiStudioTitle: string;
      aiStudioSub: string;
      jsonSchemaTitle: string;
      copySchema: string;
      copied: string;
      qaEdgeTitle: string;
      qaEdgeSub: string;
      youtubeTitle: string;
      youtubeSub: string;
      statusPassed: string;
      statusPending: string;
      statusBlocked: string;
    };
    audit: {
      heading: string;
      sub: string;
      openWebhookDocs: string;
      empty: string;
    };
  };
}

export const ADMIN_COPY: Record<Locale, AdminCopy> = {
  en: {
    navBlog: 'Blog',
    navAdmin: 'Admin CMS',
    accountBtn: 'Account',
    adminAccessBtn: 'Admin CMS',
    suspendedBannerTitle: 'Account suspended',
    suspendedBannerBody:
      'Your Pro access is paused. Settle your overdue invoice or contact support to reactivate your account.',
    suspendedContactBtn: 'Open account',
    suspendedPayBtn: 'Simulate payment & reactivate',
    blog: {
      heading: 'Guides & articles',
      subheading:
        'Practical training notes, joint-safe swaps, and real 15-minute routines published from the calathltx.com CMS.',
      meta: 'Updated from CMS',
      allCategories: 'All',
      readMore: 'Read article',
      readMinutes: 'min read',
      emptyState: 'No published articles match this category yet.',
      closeArticle: 'Close article',
      categories: {
        nutrition: 'Nutrition',
        sleep: 'Sleep',
        recovery: 'Recovery',
        training: 'Training',
        technique: 'Technique',
        injury: 'Injury safety',
        story: 'Stories',
        update: 'Updates',
      },
    },
    auth: {
      tabSignIn: 'Sign in',
      tabRegister: 'Create account',
      passwordLabel: 'Password',
      passwordPlaceholder: 'At least 6 characters',
      passwordTooShort: 'Password must be at least 6 characters.',
      wrongCredentials:
        'Email or password does not match any registered member.',
      emailExists: 'An account with this email already exists.',
      ownerQuickBtn: 'Open Admin CMS (owner preview)',
      ownerNote:
        'Sign in with Google for your shared member account. Local preview accounts do not activate shared features or paid memberships.',
      memberStatusLabel: 'Account status',
      statusActive: 'Active',
      statusPastDue: 'Past due',
      statusSuspended: 'Suspended',
      suspendedNotice:
        'This account is suspended. Pro features and workout logging are locked until reactivated.',
      restorePaymentBtn: 'Simulate invoice payment',
      openAdminBtn: 'Open Admin CMS',
      roleAdmin: 'Admin',
      roleMember: 'Member',
      planLabel: 'Active plan',
    },
    admin: {
      title: 'calathltx.com Admin CMS',
      subtitle:
        'Manage blog articles, members, automated billing suspension, user & site analytics, and internal strategy.',
      internalBadge: 'Internal workspace · Hidden from public visitors',
      close: 'Back to site',
      tabs: {
        overview: 'Analytics',
        members: 'Members',
        blog: 'Blog & CMS',
        playbook: 'Internal Playbook',
        audit: 'Billing & Log',
      },
      kpis: {
        totalMembers: 'Total members',
        activePro: 'Active Pro',
        mrr: 'Monthly revenue (MRR)',
        suspendedPastDue: 'Suspended / Past due',
        publishedPosts: 'Published articles',
      },
      charts: {
        memberGrowth: 'Member growth (6 months)',
        revenueGrowth: 'Revenue (MRR) & churn',
        avgWorkouts: 'Avg. weekly workouts per member',
        injurySplit: 'Reported limitations across members',
        totalSeries: 'Total members',
        proSeries: 'Active Pro',
        mrrSeries: 'MRR (EUR)',
        churnSeries: 'Suspended',
        workoutsSeries: 'Workouts / week',
      },
      autoBilling: {
        title: 'Automatic suspension on unpaid invoices',
        desc: 'Checks overdue/failed Pro members and suspends access automatically after the grace period expires.',
        enabledLabel: 'Auto-suspend unpaid members',
        graceDaysLabel: 'Grace period (days)',
        runNowBtn: 'Run billing check now',
        resultNone: 'All Pro members are compliant. No new suspensions.',
        resultSuspended: 'Auto-suspended {count} overdue member(s).',
      },
      members: {
        searchPlaceholder: 'Search name or email...',
        exportCsv: 'Export CSV',
        addMember: 'Add member',
        allFilter: 'All',
        activeFilter: 'Active',
        pastDueFilter: 'Past due',
        suspendedFilter: 'Suspended',
        colMember: 'Member',
        colPlan: 'Plan',
        colStatus: 'Status',
        colBilling: 'Billing',
        colWorkouts: 'Workouts',
        colNextBill: 'Next bill',
        colActions: 'Actions',
        btnProgress: 'Progress',
        btnSuspend: 'Suspend',
        btnReactivate: 'Reactivate',
        btnMarkPaid: 'Mark paid',
        btnMarkOverdue: 'Mark overdue',
        btnTogglePlan: 'Switch plan',
        addTitle: 'Add member to registry',
        nameLabel: 'Full name',
        emailLabel: 'Email address',
        planLabel: 'Plan',
        saveBtn: 'Add member',
        cancelBtn: 'Cancel',
        progressTitle: 'Individual progression',
        weightTrend: 'Body weight (kg)',
        workoutTrend: 'Weekly workouts',
        strengthTrend: 'Strength & core progression',
        pushupsLabel: 'Push-ups',
        squatsLabel: 'Squats',
        plankLabel: 'Plank (s)',
        readinessLabel: 'Readiness',
        streakLabel: 'Streak',
        injuriesLabel: 'Limitations',
        none: 'None',
        manualSuspendReason: 'Manual suspension by admin',
      },
      cms: {
        newPost: 'New article',
        editPost: 'Edit article',
        allPosts: 'All posts',
        published: 'Published',
        draft: 'Draft',
        titleLabel: 'Headline',
        categoryLabel: 'Category',
        localeLabel: 'Language visibility',
        allLocales: 'All languages',
        authorLabel: 'Author',
        readMinLabel: 'Read time (min)',
        coverLabel: 'Cover image',
        excerptLabel: 'Excerpt',
        bodyLabel: 'Article body',
        bodyHint:
          'Separate paragraphs with a blank line. Rendered safely as plain structured text.',
        savePost: 'Save article',
        cancel: 'Cancel',
        publishBtn: 'Publish',
        unpublishBtn: 'Move to draft',
        deleteBtn: 'Delete',
        editBtn: 'Edit',
        savedNotice: 'Article saved and synced with the public blog.',
      },
      playbook: {
        heading: 'Internal strategy & QA playbook',
        notice:
          'Only visible inside Admin CMS. Removed from the public landing page so visitors only see user-facing training value.',
        aiStudioTitle: 'Google AI Studio · Schema & image pipeline',
        aiStudioSub:
          'Strict JSON workout contracts and unified 2×2 flat-vector illustration workflow.',
        jsonSchemaTitle: 'Strict JSON schema (15-min injury-adapted session)',
        copySchema: 'Copy JSON',
        copied: 'Copied',
        qaEdgeTitle: 'QA edge-case tests',
        qaEdgeSub:
          'Verify automatic exercise swaps for knee, shoulder, wrist, and lower back.',
        youtubeTitle:
          'YouTube growth engine · Phase 3 · Distribution & community',
        youtubeSub:
          'Combine short form cues with real-time follow-along workouts featuring a visible 40/20 clock and on-screen swaps.',
        statusPassed: 'Passed',
        statusPending: 'Pending',
        statusBlocked: 'Blocked',
      },
      audit: {
        heading: 'Billing & system audit log',
        sub: 'Tracks automatic suspensions, manual status changes, renewals, and CMS updates.',
        openWebhookDocs: 'View Creem webhook & Firebase rules',
        empty: 'No events logged yet.',
      },
    },
  },
  sv: {
    navBlog: 'Blogg',
    navAdmin: 'Admin CMS',
    accountBtn: 'Konto',
    adminAccessBtn: 'Admin CMS',
    suspendedBannerTitle: 'Kontot är avstängt',
    suspendedBannerBody:
      'Din Pro-åtkomst är pausad. Reglera din förfallna betalning eller kontakta support för att återaktivera kontot.',
    suspendedContactBtn: 'Öppna konto',
    suspendedPayBtn: 'Simulera betalning & återaktivera',
    blog: {
      heading: 'Guider & artiklar',
      subheading:
        'Praktiska träningstips, skonsamma övningsbyten och 15-minuters upplägg direkt från calathltx.com CMS.',
      meta: 'Uppdateras från CMS',
      allCategories: 'Alla',
      readMore: 'Läs artikel',
      readMinutes: 'min läsning',
      emptyState: 'Inga publicerade artiklar matchar denna kategori än.',
      closeArticle: 'Stäng artikel',
      categories: {
        nutrition: 'Kost',
        sleep: 'Sömn',
        recovery: 'Återhämtning',
        training: 'Träning',
        technique: 'Teknik',
        injury: 'Skadeanpassning',
        story: 'Case studies',
        update: 'Nyheter',
      },
    },
    auth: {
      tabSignIn: 'Logga in',
      tabRegister: 'Skapa konto',
      passwordLabel: 'Lösenord',
      passwordPlaceholder: 'Minst 6 tecken',
      passwordTooShort: 'Lösenordet måste vara minst 6 tecken.',
      wrongCredentials:
        'E-postadress eller lösenord stämmer inte med något registrerat konto.',
      emailExists: 'Ett konto med den här e-postadressen finns redan.',
      ownerQuickBtn: 'Öppna Admin CMS (ägare/demo)',
      ownerNote:
        'Logga in med Google för ditt delade medlemskonto. Lokala förhandsvisningar aktiverar inte delade funktioner eller betalmedlemskap.',
      memberStatusLabel: 'Kontostatus',
      statusActive: 'Aktiv',
      statusPastDue: 'Förfallen betalning',
      statusSuspended: 'Avstängd',
      suspendedNotice:
        'Det här kontot är avstängt. Pro-funktioner och passloggning är låsta tills kontot återaktiveras.',
      restorePaymentBtn: 'Simulera fakturabetalning',
      openAdminBtn: 'Öppna Admin CMS',
      roleAdmin: 'Admin',
      roleMember: 'Medlem',
      planLabel: 'Aktiv plan',
    },
    admin: {
      title: 'calathltx.com Admin CMS',
      subtitle:
        'Hantera bloggartiklar, medlemsregister, automatisk avstängning vid utebliven betalning, grafer och intern strategi.',
      internalBadge: 'Intern arbetsyta · Dold för publika besökare',
      close: 'Tillbaka till sidan',
      tabs: {
        overview: 'Grafer & KPI',
        members: 'Medlemmar',
        blog: 'Blogg & CMS',
        playbook: 'Intern plan',
        audit: 'Betalning & logg',
      },
      kpis: {
        totalMembers: 'Totalt antal medlemmar',
        activePro: 'Aktiva Pro',
        mrr: 'Månadsintäkt (MRR)',
        suspendedPastDue: 'Avstängda / förfallna',
        publishedPosts: 'Publicerade artiklar',
      },
      charts: {
        memberGrowth: 'Medlemstillväxt (6 månader)',
        revenueGrowth: 'Intäkter (MRR) & avstängda',
        avgWorkouts: 'Snitt pass/vecka per medlem',
        injurySplit: 'Rapporterade begränsningar',
        totalSeries: 'Totalt medlemmar',
        proSeries: 'Aktiva Pro',
        mrrSeries: 'MRR (EUR)',
        churnSeries: 'Avstängda',
        workoutsSeries: 'Pass / vecka',
      },
      autoBilling: {
        title: 'Automatisk avstängning vid obetald faktura',
        desc: 'Kontrollerar förfallna/misslyckade Pro-medlemmar och stänger automatiskt av åtkomsten efter respitperioden.',
        enabledLabel: 'Stäng av obetalda automatiskt',
        graceDaysLabel: 'Respitperiod (dagar)',
        runNowBtn: 'Kör betalningskontroll nu',
        resultNone: 'Alla Pro-medlemmar är i fas. Inga nya avstängningar.',
        resultSuspended:
          'Stängde automatiskt av {count} förfallen/obetald medlem.',
      },
      members: {
        searchPlaceholder: 'Sök namn eller e-post...',
        exportCsv: 'Exportera CSV',
        addMember: 'Lägg till medlem',
        allFilter: 'Alla',
        activeFilter: 'Aktiva',
        pastDueFilter: 'Förfallna',
        suspendedFilter: 'Avstängda',
        colMember: 'Medlem',
        colPlan: 'Plan',
        colStatus: 'Status',
        colBilling: 'Betalning',
        colWorkouts: 'Pass',
        colNextBill: 'Nästa dragning',
        colActions: 'Åtgärder',
        btnProgress: 'Utveckling',
        btnSuspend: 'Stäng av',
        btnReactivate: 'Återaktivera',
        btnMarkPaid: 'Markera betald',
        btnMarkOverdue: 'Markera förfallen',
        btnTogglePlan: 'Byt plan',
        addTitle: 'Lägg till medlem i registret',
        nameLabel: 'Fullständigt namn',
        emailLabel: 'E-postadress',
        planLabel: 'Plan',
        saveBtn: 'Lägg till',
        cancelBtn: 'Avbryt',
        progressTitle: 'Medlemmens utveckling',
        weightTrend: 'Kroppsvikt (kg)',
        workoutTrend: 'Pass per vecka',
        strengthTrend: 'Styrka & bål',
        pushupsLabel: 'Armhävningar',
        squatsLabel: 'Knäböj',
        plankLabel: 'Plankan (s)',
        readinessLabel: 'Beredskap',
        streakLabel: 'Svit',
        injuriesLabel: 'Begränsningar',
        none: 'Inga',
        manualSuspendReason: 'Manuellt avstängd av admin',
      },
      cms: {
        newPost: 'Ny artikel',
        editPost: 'Redigera artikel',
        allPosts: 'Alla inlägg',
        published: 'Publicerad',
        draft: 'Utkast',
        titleLabel: 'Rubrik',
        categoryLabel: 'Kategori',
        localeLabel: 'Språkvisning',
        allLocales: 'Alla språk',
        authorLabel: 'Författare',
        readMinLabel: 'Lästid (min)',
        coverLabel: 'Omslagsbild',
        excerptLabel: 'Ingress',
        bodyLabel: 'Brödtext',
        bodyHint:
          'Separera stycken med en tomrad. Renderas säkert som strukturerad text.',
        savePost: 'Spara artikel',
        cancel: 'Avbryt',
        publishBtn: 'Publicera',
        unpublishBtn: 'Spara som utkast',
        deleteBtn: 'Ta bort',
        editBtn: 'Redigera',
        savedNotice: 'Artikeln sparades och syns nu i bloggsektionen.',
      },
      playbook: {
        heading: 'Intern strategi & QA-playbook',
        notice:
          'Syns enbart här i Admin CMS. Flyttad från publika startsidan så besökare bara ser kundinriktat innehåll.',
        aiStudioTitle: 'Google AI Studio · JSON-schema & bildpipeline',
        aiStudioSub:
          'Strikt JSON-schema för skadeanpassade 15-minuters pass och enhetlig 2×2-planschpipeline.',
        jsonSchemaTitle: 'Strikt JSON-schema (skadeanpassat 15-minuters pass)',
        copySchema: 'Kopiera JSON',
        copied: 'Kopierat',
        qaEdgeTitle: 'QA-tester av edge-cases',
        qaEdgeSub:
          'Kontrollera automatiska byten för knä, axel, handled och ländrygg.',
        youtubeTitle: 'YouTube-tillväxtmotor · Fas 3 · Spridning & community',
        youtubeSub:
          'Kombinera korta tekniktips med realtidspass med synlig 40/20-klocka och skadealternativ direkt i bild.',
        statusPassed: 'Godkänd',
        statusPending: 'Pågår',
        statusBlocked: 'Blockerad',
      },
      audit: {
        heading: 'Betalnings- & händelselogg',
        sub: 'Spårar automatiska avstängningar, manuella ändringar, förnyelser och CMS-publiceringar.',
        openWebhookDocs: 'Visa Creem webhook & Firebase-regler',
        empty: 'Inga händelser loggade ännu.',
      },
    },
  },
  fr: {
    navBlog: 'Blog',
    navAdmin: 'Admin CMS',
    accountBtn: 'Compte',
    adminAccessBtn: 'Admin CMS',
    suspendedBannerTitle: 'Compte suspendu',
    suspendedBannerBody:
      'Votre accès Pro est en pause. Réglez la facture en retard ou contactez le support pour réactiver le compte.',
    suspendedContactBtn: 'Ouvrir le compte',
    suspendedPayBtn: 'Simuler le paiement & réactiver',
    blog: {
      heading: 'Guides & articles',
      subheading:
        'Conseils pratiques, alternatives articulaires et routines de 15 minutes publiés depuis le CMS calathltx.com.',
      meta: 'Mis à jour depuis le CMS',
      allCategories: 'Tous',
      readMore: 'Lire l’article',
      readMinutes: 'min',
      emptyState: 'Aucun article publié dans cette catégorie.',
      closeArticle: 'Fermer',
      categories: {
        nutrition: 'Nutrition',
        sleep: 'Sommeil',
        recovery: 'Récupération',
        training: 'Entraînement',
        technique: 'Technique',
        injury: 'Prévention',
        story: 'Témoignages',
        update: 'Mises à jour',
      },
    },
    auth: {
      tabSignIn: 'Connexion',
      tabRegister: 'Créer un compte',
      passwordLabel: 'Mot de passe',
      passwordPlaceholder: '6 caractères minimum',
      passwordTooShort: 'Le mot de passe doit contenir au moins 6 caractères.',
      wrongCredentials: 'Email ou mot de passe incorrect.',
      emailExists: 'Un compte avec cet email existe déjà.',
      ownerQuickBtn: 'Ouvrir Admin CMS (aperçu)',
      ownerNote:
        'Connectez-vous avec Google pour votre compte membre partagé. Les comptes de prévisualisation locaux n’activent ni fonctions partagées ni abonnement payant.',
      memberStatusLabel: 'Statut du compte',
      statusActive: 'Actif',
      statusPastDue: 'En retard',
      statusSuspended: 'Suspendu',
      suspendedNotice:
        'Ce compte est suspendu. Les fonctions Pro et la journalisation sont bloquées.',
      restorePaymentBtn: 'Simuler un paiement',
      openAdminBtn: 'Ouvrir Admin CMS',
      roleAdmin: 'Admin',
      roleMember: 'Membre',
      planLabel: 'Offre active',
    },
    admin: {
      title: 'calathltx.com Admin CMS',
      subtitle:
        'Gérez le blog, les membres, la suspension automatique pour impayé, les graphiques et le playbook interne.',
      internalBadge: 'Espace interne · Masqué du public',
      close: 'Retour au site',
      tabs: {
        overview: 'Analyses',
        members: 'Membres',
        blog: 'Blog & CMS',
        playbook: 'Playbook interne',
        audit: 'Facturation & journal',
      },
      kpis: {
        totalMembers: 'Membres totaux',
        activePro: 'Pro actifs',
        mrr: 'Revenu mensuel (MRR)',
        suspendedPastDue: 'Suspendus / en retard',
        publishedPosts: 'Articles publiés',
      },
      charts: {
        memberGrowth: 'Croissance des membres (6 mois)',
        revenueGrowth: 'Revenus (MRR) & suspensions',
        avgWorkouts: 'Séances moy./semaine par membre',
        injurySplit: 'Limitations signalées',
        totalSeries: 'Membres totaux',
        proSeries: 'Pro actifs',
        mrrSeries: 'MRR (EUR)',
        churnSeries: 'Suspendus',
        workoutsSeries: 'Séances / sem.',
      },
      autoBilling: {
        title: 'Suspension automatique des impayés',
        desc: 'Vérifie les membres Pro en retard et suspend automatiquement l’accès après la période de grâce.',
        enabledLabel: 'Auto-suspendre les impayés',
        graceDaysLabel: 'Délai de grâce (jours)',
        runNowBtn: 'Vérifier maintenant',
        resultNone: 'Tous les membres Pro sont à jour.',
        resultSuspended: '{count} membre(s) suspendu(s) automatiquement.',
      },
      members: {
        searchPlaceholder: 'Rechercher un nom ou email...',
        exportCsv: 'Exporter CSV',
        addMember: 'Ajouter un membre',
        allFilter: 'Tous',
        activeFilter: 'Actifs',
        pastDueFilter: 'En retard',
        suspendedFilter: 'Suspendus',
        colMember: 'Membre',
        colPlan: 'Offre',
        colStatus: 'Statut',
        colBilling: 'Paiement',
        colWorkouts: 'Séances',
        colNextBill: 'Prochaine échéance',
        colActions: 'Actions',
        btnProgress: 'Progrès',
        btnSuspend: 'Suspendre',
        btnReactivate: 'Réactiver',
        btnMarkPaid: 'Marquer payé',
        btnMarkOverdue: 'Marquer impayé',
        btnTogglePlan: 'Changer offre',
        addTitle: 'Ajouter un membre',
        nameLabel: 'Nom complet',
        emailLabel: 'Email',
        planLabel: 'Offre',
        saveBtn: 'Ajouter',
        cancelBtn: 'Annuler',
        progressTitle: 'Progression individuelle',
        weightTrend: 'Poids (kg)',
        workoutTrend: 'Séances / semaine',
        strengthTrend: 'Force & gainage',
        pushupsLabel: 'Pompes',
        squatsLabel: 'Squats',
        plankLabel: 'Planche (s)',
        readinessLabel: 'Score',
        streakLabel: 'Série',
        injuriesLabel: 'Limitations',
        none: 'Aucune',
        manualSuspendReason: 'Suspension manuelle par admin',
      },
      cms: {
        newPost: 'Nouvel article',
        editPost: 'Modifier l’article',
        allPosts: 'Tous les articles',
        published: 'Publié',
        draft: 'Brouillon',
        titleLabel: 'Titre',
        categoryLabel: 'Catégorie',
        localeLabel: 'Langue',
        allLocales: 'Toutes les langues',
        authorLabel: 'Auteur',
        readMinLabel: 'Lecture (min)',
        coverLabel: 'Image de couverture',
        excerptLabel: 'Résumé',
        bodyLabel: 'Contenu',
        bodyHint: 'Séparez les paragraphes par une ligne vide.',
        savePost: 'Enregistrer',
        cancel: 'Annuler',
        publishBtn: 'Publier',
        unpublishBtn: 'Passer en brouillon',
        deleteBtn: 'Supprimer',
        editBtn: 'Modifier',
        savedNotice: 'Article enregistré et synchronisé.',
      },
      playbook: {
        heading: 'Stratégie interne & QA',
        notice:
          'Visible uniquement dans l’Admin CMS et retiré de la page publique.',
        aiStudioTitle: 'Google AI Studio · Schéma JSON & images',
        aiStudioSub:
          'Schéma strict pour séances de 15 min et pipeline vectoriel 2×2.',
        jsonSchemaTitle: 'Schéma JSON strict (15 min adapté)',
        copySchema: 'Copier JSON',
        copied: 'Copié',
        qaEdgeTitle: 'Tests QA cas limites',
        qaEdgeSub:
          'Vérifier les remplacements genou, épaule, poignet, lombaires.',
        youtubeTitle: 'Moteur YouTube · Phase 3 · Distribution',
        youtubeSub: '3–5 Shorts/semaine + séances 15 min avec chrono 40/20.',
        statusPassed: 'Validé',
        statusPending: 'En cours',
        statusBlocked: 'Bloqué',
      },
      audit: {
        heading: 'Journal facturation & système',
        sub: 'Historique des suspensions automatiques, paiements et publications.',
        openWebhookDocs: 'Voir webhook Creem & règles Firebase',
        empty: 'Aucun événement enregistré.',
      },
    },
  },
  de: {
    navBlog: 'Blog',
    navAdmin: 'Admin CMS',
    accountBtn: 'Konto',
    adminAccessBtn: 'Admin CMS',
    suspendedBannerTitle: 'Konto gesperrt',
    suspendedBannerBody:
      'Dein Pro-Zugang ist pausiert. Begleiche die offene Rechnung oder kontaktiere den Support zur Reaktivierung.',
    suspendedContactBtn: 'Konto öffnen',
    suspendedPayBtn: 'Zahlung simulieren & reaktivieren',
    blog: {
      heading: 'Ratgeber & Artikel',
      subheading:
        'Praxisnahe Trainingstipps, gelenkschonende Alternativen und 15-Minuten-Routinen aus dem calathltx.com-CMS.',
      meta: 'Aus dem CMS aktualisiert',
      allCategories: 'Alle',
      readMore: 'Artikel lesen',
      readMinutes: 'Min.',
      emptyState: 'Noch keine veröffentlichten Artikel in dieser Kategorie.',
      closeArticle: 'Schließen',
      categories: {
        nutrition: 'Ernährung',
        sleep: 'Schlaf',
        recovery: 'Erholung',
        training: 'Training',
        technique: 'Technik',
        injury: 'Prävention',
        story: 'Erfahrungen',
        update: 'Updates',
      },
    },
    auth: {
      tabSignIn: 'Anmelden',
      tabRegister: 'Konto erstellen',
      passwordLabel: 'Passwort',
      passwordPlaceholder: 'Mindestens 6 Zeichen',
      passwordTooShort: 'Passwort muss mindestens 6 Zeichen lang sein.',
      wrongCredentials: 'E-Mail oder Passwort stimmt nicht überein.',
      emailExists: 'Diese E-Mail ist bereits registriert.',
      ownerQuickBtn: 'Admin CMS öffnen (Vorschau)',
      ownerNote:
        'Melde dich mit Google für dein geteiltes Mitgliedskonto an. Lokale Vorschaukonten aktivieren weder geteilte Funktionen noch bezahlte Mitgliedschaften.',
      memberStatusLabel: 'Kontostatus',
      statusActive: 'Aktiv',
      statusPastDue: 'Überfällig',
      statusSuspended: 'Gesperrt',
      suspendedNotice:
        'Dieses Konto ist gesperrt. Pro-Funktionen sind bis zur Reaktivierung deaktiviert.',
      restorePaymentBtn: 'Zahlung simulieren',
      openAdminBtn: 'Admin CMS öffnen',
      roleAdmin: 'Admin',
      roleMember: 'Mitglied',
      planLabel: 'Aktiver Tarif',
    },
    admin: {
      title: 'calathltx.com Admin CMS',
      subtitle:
        'Verwalte Blogartikel, Mitglieder, automatische Sperrung bei Zahlungsverzug, Analysen und interne Strategie.',
      internalBadge: 'Interner Bereich · Für Besucher verborgen',
      close: 'Zurück zur Seite',
      tabs: {
        overview: 'Analysen',
        members: 'Mitglieder',
        blog: 'Blog & CMS',
        playbook: 'Internes Playbook',
        audit: 'Abrechnung & Log',
      },
      kpis: {
        totalMembers: 'Mitglieder gesamt',
        activePro: 'Aktive Pro',
        mrr: 'Monatsumsatz (MRR)',
        suspendedPastDue: 'Gesperrt / überfällig',
        publishedPosts: 'Veröffentlichte Artikel',
      },
      charts: {
        memberGrowth: 'Mitgliederwachstum (6 Monate)',
        revenueGrowth: 'Umsatz (MRR) & Sperrungen',
        avgWorkouts: 'Ø Einheiten/Woche je Mitglied',
        injurySplit: 'Gemeldete Einschränkungen',
        totalSeries: 'Gesamt',
        proSeries: 'Aktive Pro',
        mrrSeries: 'MRR (EUR)',
        churnSeries: 'Gesperrt',
        workoutsSeries: 'Einheiten / Woche',
      },
      autoBilling: {
        title: 'Automatische Sperrung bei offenen Zahlungen',
        desc: 'Prüft überfällige Pro-Mitglieder und sperrt den Zugang automatisch nach Ablauf der Kulanzfrist.',
        enabledLabel: 'Unbezahlte automatisch sperren',
        graceDaysLabel: 'Kulanzfrist (Tage)',
        runNowBtn: 'Zahlungsprüfung starten',
        resultNone: 'Alle Pro-Mitglieder sind auf dem neuesten Stand.',
        resultSuspended:
          '{count} überfällige(s) Mitglied(er) automatisch gesperrt.',
      },
      members: {
        searchPlaceholder: 'Name oder E-Mail suchen...',
        exportCsv: 'CSV exportieren',
        addMember: 'Mitglied hinzufügen',
        allFilter: 'Alle',
        activeFilter: 'Aktiv',
        pastDueFilter: 'Überfällig',
        suspendedFilter: 'Gesperrt',
        colMember: 'Mitglied',
        colPlan: 'Tarif',
        colStatus: 'Status',
        colBilling: 'Zahlung',
        colWorkouts: 'Einheiten',
        colNextBill: 'Nächste Abbuchung',
        colActions: 'Aktionen',
        btnProgress: 'Verlauf',
        btnSuspend: 'Sperren',
        btnReactivate: 'Reaktivieren',
        btnMarkPaid: 'Als bezahlt',
        btnMarkOverdue: 'Als überfällig',
        btnTogglePlan: 'Tarif wechseln',
        addTitle: 'Mitglied anlegen',
        nameLabel: 'Name',
        emailLabel: 'E-Mail',
        planLabel: 'Tarif',
        saveBtn: 'Hinzufügen',
        cancelBtn: 'Abbrechen',
        progressTitle: 'Individuelle Entwicklung',
        weightTrend: 'Körpergewicht (kg)',
        workoutTrend: 'Einheiten / Woche',
        strengthTrend: 'Kraft & Core',
        pushupsLabel: 'Liegestütze',
        squatsLabel: 'Kniebeugen',
        plankLabel: 'Plank (s)',
        readinessLabel: 'Score',
        streakLabel: 'Serie',
        injuriesLabel: 'Einschränkungen',
        none: 'Keine',
        manualSuspendReason: 'Manuell durch Admin gesperrt',
      },
      cms: {
        newPost: 'Neuer Artikel',
        editPost: 'Artikel bearbeiten',
        allPosts: 'Alle Beiträge',
        published: 'Veröffentlicht',
        draft: 'Entwurf',
        titleLabel: 'Titel',
        categoryLabel: 'Kategorie',
        localeLabel: 'Sprache',
        allLocales: 'Alle Sprachen',
        authorLabel: 'Autor',
        readMinLabel: 'Lesezeit (Min.)',
        coverLabel: 'Titelbild',
        excerptLabel: 'Kurztext',
        bodyLabel: 'Artikeltext',
        bodyHint: 'Absätze mit einer Leerzeile trennen.',
        savePost: 'Speichern',
        cancel: 'Abbrechen',
        publishBtn: 'Veröffentlichen',
        unpublishBtn: 'Als Entwurf',
        deleteBtn: 'Löschen',
        editBtn: 'Bearbeiten',
        savedNotice: 'Artikel gespeichert und im Blog sichtbar.',
      },
      playbook: {
        heading: 'Interne Strategie & QA-Playbook',
        notice:
          'Nur im Admin CMS sichtbar und von der öffentlichen Startseite entfernt.',
        aiStudioTitle: 'Google AI Studio · JSON-Schema & Bildpipeline',
        aiStudioSub:
          'Striktes JSON-Schema für 15-Min-Sessions & einheitliche 2×2-Vektorpipeline.',
        jsonSchemaTitle: 'Striktes JSON-Schema (15 Min angepasst)',
        copySchema: 'JSON kopieren',
        copied: 'Kopiert',
        qaEdgeTitle: 'QA-Edge-Case-Tests',
        qaEdgeSub:
          'Tauschlogik für Knie, Schulter, Handgelenk & Lendenwirbelsäule prüfen.',
        youtubeTitle: 'YouTube-Wachstumsmotor · Phase 3',
        youtubeSub:
          '3–5 Shorts/Woche + 15-Min-Follow-Along mit sichtbarer 40/20-Uhr.',
        statusPassed: 'Bestanden',
        statusPending: 'Offen',
        statusBlocked: 'Blockiert',
      },
      audit: {
        heading: 'Abrechnungs- & Systemprotokoll',
        sub: 'Protokolliert automatische Sperrungen, Zahlungen und CMS-Änderungen.',
        openWebhookDocs: 'Creem-Webhook & Firebase-Regeln',
        empty: 'Noch keine Einträge.',
      },
    },
  },
};
