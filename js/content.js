/* =====================================================================
   ΠΕΡΙΕΧΟΜΕΝΟ ΙΣΤΟΣΕΛΙΔΑΣ — VERSION 3 (δοκιμαστικά στοιχεία)
   ---------------------------------------------------------------------
   Όλα τα κείμενα και τα έργα βρίσκονται σε αυτό το αρχείο.
   Κάθε κείμενο έχει δύο εκδοχές:  el: "Ελληνικά",  en: "English"

   - Μην σβήνετε τα εισαγωγικά " " ούτε τα κόμματα στο τέλος κάθε γραμμής.
   - Οι φωτογραφίες μπαίνουν στον φάκελο assets/img/ (δείτε README.md).
   ===================================================================== */

window.SITE_CONTENT = {
  defaultLang: "el",

  /* Τίτλος καρτέλας browser και περιγραφή για Google */
  meta: {
    title: {
      el: "Άγγελος Χατζάτογλου — Αρχιτέκτων Μηχανικός",
      en: "Angelos Chatzatoglou — Architect",
    },
    description: {
      el: "Αρχιτεκτονικό γραφείο στη Ρόδο. Κατοικίες, ανακαινίσεις, γραφεία και χώροι εστίασης.",
      en: "Architecture studio in Rhodes. Houses, renovations, offices and hospitality spaces.",
    },
  },

  /* Βασικά στοιχεία.
     Το όνομα και το επώνυμο εμφανίζονται χωρισμένα από τη γραμμή του άξονα.
     Το "initial" είναι το γράμμα μέσα στον κύκλο, στην κορυφή του άξονα. */
  person: {
    firstName: { el: "Άγγελος", en: "Angelos" },
    lastName: { el: "Χατζάτογλου", en: "Chatzatoglou" },
    initial: { el: "Α", en: "A" },
    role: { el: "Αρχιτέκτων μηχανικός", en: "Architect" },
    city: { el: "Ρόδος", en: "Rhodes" },
  },

  /* Πρώτη οθόνη */
  intro: {
    tagline: {
      el: "Σχεδιάζω απλούς, φωτεινούς χώρους που ταιριάζουν στον τόπο τους και στους ανθρώπους που ζουν μέσα τους.",
      en: "I design simple, light-filled spaces shaped by their place and by the people who live in them.",
    },
  },

  /* Σχετικά */
  about: {
    lead: {
      el: "Η καλή αρχιτεκτονική ξεκινά από την προσεκτική ακρόαση.",
      en: "Good architecture starts with careful listening.",
    },
    text: {
      el: [
        "Είμαι αρχιτέκτων μηχανικός και ίδρυσα το γραφείο μου στη Ρόδο το 2018. Από τότε έχω σχεδιάσει κατοικίες, ανακαινίσεις, γραφεία και χώρους εστίασης.",
        "Αναλαμβάνω κάθε έργο από την πρώτη ιδέα μέχρι την ολοκλήρωση: μελέτη, αδειοδότηση και επίβλεψη κατασκευής. Δουλεύω με μια μικρή ομάδα μηχανικών και με τεχνίτες που εμπιστεύομαι, με λίγα, καλά υλικά και προσοχή στο φως, στις αναλογίες και στη λεπτομέρεια.",
      ],
      en: [
        "I am an architect and founded my studio in Rhodes in 2018. Since then I have designed houses, renovations, offices and hospitality spaces.",
        "I take each project from the first idea to completion: design, permits and site supervision. I work with a small team of engineers and craftspeople I trust, using few, good materials and paying close attention to light, proportion and detail.",
      ],
    },
    /* Βάλτε null αν δεν θέλετε φωτογραφία:  portrait: null, */
    portrait: "assets/img/about.jpg",
    portraitAlt: {
      el: "Μακέτα κατοικίας με πισίνα και κήπο",
      en: "Scale model of a house with a pool and garden",
    },

    education: [
      {
        years: "2010 — 2015",
        title: { el: "Τμήμα Αρχιτεκτόνων Μηχανικών", en: "Department of Architecture" },
        school: { el: "Πανεπιστήμιο Θεσσαλίας, Βόλος", en: "University of Thessaly, Volos" },
      },
      {
        years: "2018",
        title: { el: "Ίδρυση αρχιτεκτονικού γραφείου", en: "Founded own architecture studio" },
        school: { el: "Ρόδος", en: "Rhodes" },
      },
      {
        years: "2018",
        title: { el: "Μέλος Τεχνικού Επιμελητηρίου Ελλάδας", en: "Member of the Technical Chamber of Greece" },
        school: { el: "ΤΕΕ", en: "TEE" },
      },
    ],

    services: {
      el: [
        "Αρχιτεκτονικός σχεδιασμός νέων κτιρίων",
        "Ανακαινίσεις κατοικιών και καταστημάτων",
        "Αποκατάσταση παραδοσιακών κτιρίων",
        "Σχεδιασμός εσωτερικών χώρων",
        "Άδειες δόμησης και τακτοποιήσεις",
        "Επίβλεψη κατασκευής",
      ],
      en: [
        "Architectural design of new buildings",
        "Renovation of homes and shops",
        "Restoration of traditional buildings",
        "Interior design",
        "Building permits and legalisation",
        "Construction supervision",
      ],
    },
  },

  /* Έργα
     - slug: μοναδικό όνομα με λατινικούς χαρακτήρες, χωρίς κενά (εμφανίζεται στο link).
       Μην χρησιμοποιείτε τα: projects, about, contact (είναι δεσμευμένα για τις σελίδες).
     - images: η πρώτη φωτογραφία είναι και το εξώφυλλο του έργου
     - place: η περιοχή του έργου, μόνο αυτή εμφανίζεται στην κινούμενη λωρίδα στο κάτω μέρος της οθόνης
       (αν λείπει, παίρνει το πρώτο μέρος του location, πριν το κόμμα)
     - Για νέο έργο, αντιγράψτε ένα ολόκληρο { ... }, και αλλάξτε τα στοιχεία. */
  projects: [
    {
      slug: "akadimia-rodou",
      title: { el: "Ακαδημία Ρόδου — ιστορικό κτίριο", en: "Academy of Rhodes — historical building" },
      location: { el: "Ρόδος", en: "Rhodes" },
      place: { el: "Ρόδος", en: "Rhodes" },
      year: "2026",
      type: { el: "αποκατάσταση", en: "restoration" },
      area: "500 m²",
      description: {
        el: [
          "Αποκατάσταση και επανάχρηση ιστορικού κτιρίου στη Ρόδο, με σεβασμό στην αρχική μορφή και στα υλικά του.",
          "Η νέα χρήση εντάσσεται διακριτικά στους υπάρχοντες χώρους και αναδεικνύει τα αρχικά στοιχεία του κτιρίου.",
        ],
        en: [
          "Restoration and reuse of a historical building in Rhodes, respecting its original form and materials.",
          "The new use fits discreetly into the existing spaces and brings out the building's original features.",
        ],
      },
      images: [
        "assets/img/projects/akadimia rodou-historical building/1.png",
        "assets/img/projects/akadimia rodou-historical building/2.png",
        "assets/img/projects/akadimia rodou-historical building/3.png",
        "assets/img/projects/akadimia rodou-historical building/4.png",
        "assets/img/projects/akadimia rodou-historical building/5.png",
        "assets/img/projects/akadimia rodou-historical building/6.png",
        "assets/img/projects/akadimia rodou-historical building/7.png",
      ],
    },
    {
      slug: "koskinou-apartment",
      title: { el: "Διαμέρισμα στο Κοσκινού", en: "Apartment in Koskinou" },
      location: { el: "Κοσκινού, Ρόδος", en: "Koskinou, Rhodes" },
      place: { el: "Κοσκινού", en: "Koskinou" },
      year: "2026",
      type: { el: "κατοικία", en: "residential" },
      area: "150 m²",
      description: {
        el: [
          "Διαμέρισμα στο Κοσκινού με απλή διάταξη, φωτεινούς χώρους και προσεγμένες λεπτομέρειες.",
          "Λίγα, καλά υλικά και μελετημένος φωτισμός δημιουργούν μια ζεστή και λειτουργική καθημερινότητα.",
        ],
        en: [
          "An apartment in Koskinou with a simple layout, bright rooms and carefully considered details.",
          "A few good materials and a studied lighting scheme create a warm and practical home.",
        ],
      },
      images: [
        "assets/img/projects/koskinou-apartment/1.png",
        "assets/img/projects/koskinou-apartment/2.png",
        "assets/img/projects/koskinou-apartment/3.png",
        "assets/img/projects/koskinou-apartment/4.png",
        "assets/img/projects/koskinou-apartment/5.png",
        "assets/img/projects/koskinou-apartment/6.png",
        "assets/img/projects/koskinou-apartment/7.png",
        "assets/img/projects/koskinou-apartment/8.png",
      ],
    },
    {
      slug: "old-town-apartment",
      title: { el: "Διαμέρισμα στη Μεσαιωνική Πόλη", en: "Apartment in the Old Town" },
      location: { el: "Μεσαιωνική Πόλη, Ρόδος", en: "Old Town, Rhodes" },
      place: { el: "Μεσαιωνική Πόλη", en: "Old Town" },
      year: "2026",
      type: { el: "ανακαίνιση", en: "renovation" },
      area: "50 m²",
      description: {
        el: [
          "Ανακαίνιση διαμερίσματος μέσα στη Μεσαιωνική Πόλη της Ρόδου, με διατήρηση των πέτρινων στοιχείων και των καμαρών.",
          "Η σύγχρονη διαρρύθμιση συνυπάρχει με τον ιστορικό χαρακτήρα του κτιρίου.",
        ],
        en: [
          "Renovation of an apartment inside the Old Town of Rhodes, keeping the stonework and vaults.",
          "The contemporary layout sits alongside the building's historic character.",
        ],
      },
      images: [
        "assets/img/projects/Old town-Apartment/1.png",
        "assets/img/projects/Old town-Apartment/2.png",
        "assets/img/projects/Old town-Apartment/3.png",
        "assets/img/projects/Old town-Apartment/4.png",
        "assets/img/projects/Old town-Apartment/5.png",
        "assets/img/projects/Old town-Apartment/6.png",
        "assets/img/projects/Old town-Apartment/7.png",
        "assets/img/projects/Old town-Apartment/8.png",
      ],
    },
  ],

  /* Επικοινωνία */
  contact: {
    intro: {
      el: "Έχετε ένα έργο στο μυαλό σας; Θα χαρώ να τα πούμε.",
      en: "Have a project in mind? I would be glad to hear about it.",
    },
    email: "aggelos_c@hotmail.com",
    phone: "+30 6945 039 547",
    address: {
      el: "Κοσκινού, περιοχή Αγγελή, Ρόδος 85100",
      en: "Koskinou, Angelis area, Rhodes 85100",
    },
    /* Link για Google Maps (ή "" αν δεν θέλετε) */
    mapUrl: "https://maps.google.com/?q=Koskinou+Rhodes+85100",
    /* Δεν δόθηκαν social media: προσθέστε εδώ, π.χ. { label: "Instagram", url: "https://..." } */
    socials: [],
  },

  /* Μικρά κείμενα της διεπαφής (κουμπιά, ετικέτες) */
  ui: {
    skip: { el: "Μετάβαση στο περιεχόμενο", en: "Skip to content" },
    home: { el: "Αρχική σελίδα", en: "Home page" },
    nav: {
      label: { el: "Κύρια πλοήγηση", en: "Main navigation" },
      projects: { el: "Έργα", en: "Projects" },
      about: { el: "Σχετικά", en: "About" },
      contact: { el: "Επικοινωνία", en: "Contact" },
    },
    menu: {
      label: { el: "Μενού", en: "Menu" },
      open: { el: "Άνοιγμα μενού", en: "Open menu" },
      close: { el: "Κλείσιμο μενού", en: "Close menu" },
      index: { el: "Περιεχόμενα", en: "Contents" },
    },
    ticker: { el: "Τοποθεσίες έργων", en: "Project locations" },
    lang: {
      short: { el: "EN", en: "ΕΛ" },
      switch: { el: "Switch to English", en: "Αλλαγή σε Ελληνικά" },
    },
    fullscreen: {
      enter: { el: "Πλήρης οθόνη", en: "Full screen" },
      exit: { el: "Έξοδος από πλήρη οθόνη", en: "Exit full screen" },
    },
    intro: {
      go: { el: "Δείτε τα έργα", en: "See the projects" },
    },
    index: {
      label: { el: "Όλα τα έργα", en: "All projects" },
    },
    project: {
      back: { el: "πίσω στα έργα", en: "back to projects" },
      next: { el: "επόμενο έργο", en: "next project" },
      textMore: { el: "Μεγέθυνση κειμένου", en: "Enlarge text" },
      textLess: { el: "Σμίκρυνση κειμένου", en: "Reduce text" },
      enlarge: { el: "Μεγέθυνση φωτογραφίας {i} από {n}", en: "Enlarge photo {i} of {n}" },
      shrink: { el: "Σμίκρυνση φωτογραφίας {i} από {n}", en: "Shrink photo {i} of {n}" },
      photo: { el: "Φωτογραφία {i} από {n}", en: "Photo {i} of {n}" },
    },
    meta: {
      location: { el: "τοποθεσία", en: "location" },
      year: { el: "έτος", en: "year" },
      type: { el: "τύπος", en: "type" },
      area: { el: "εμβαδόν", en: "area" },
    },
    about: {
      education: { el: "Σπουδές και πορεία", en: "Education and career" },
      services: { el: "Υπηρεσίες", en: "Services" },
    },
    contact: {
      email: { el: "email", en: "email" },
      phone: { el: "τηλέφωνο", en: "phone" },
      address: { el: "γραφείο", en: "studio" },
      social: { el: "social media", en: "social media" },
    },
    lightbox: {
      close: { el: "Κλείσιμο", en: "Close" },
      prev: { el: "Προηγούμενη φωτογραφία", en: "Previous photo" },
      next: { el: "Επόμενη φωτογραφία", en: "Next photo" },
    },
    footer: {
      top: { el: "Επιστροφή στην αρχή", en: "Back to top" },
    },
  },
};
