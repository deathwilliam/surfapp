"use client"

import React, { createContext, useContext, useSyncExternalStore } from "react"

type Language = "es" | "en"

interface LanguageContextType {
    language: Language
    setLanguage: (lang: Language) => void
    t: (key: string) => string
}

export const translations: Record<Language, Record<string, string>> = {
    es: {
        // Navbar & User Menu
        search: "Buscar Instructores",
        howItWorks: "Cómo funciona",
        advisor: "AI Advisor",
        login: "Iniciar Sesión",
        register: "Registrarse",
        toggleMenu: "Abrir menú",
        userMenu: "Menú de usuario",
        logout: "Cerrar Sesión",
        // Footer
        footerTagline: "Conectando surfistas con los mejores instructores de El Salvador. Desde El Tunco hasta Punta Roca, tu próxima ola te espera. 🏄‍♂️🇸🇻",
        footerSurfSpots: "Playas de Surf",
        footerPlatform: "Plataforma",
        becomeInstructor: "Ser Instructor",
        footerSupport: "Soporte",
        aboutUs: "Sobre Nosotros",
        contact: "Contacto",
        terms: "Términos",
        privacy: "Privacidad",
        allRightsReserved: "Todos los derechos reservados.",
        madeWithLove: "Hecho con ❤️ para la comunidad de surf salvadoreña",
        // Auth (Login & Register)
        welcomeBack: "Bienvenido de vuelta",
        accountCreatedSuccess: "¡Cuenta creada exitosamente! Por favor inicia sesión.",
        invalidCredentials: "Credenciales inválidas",
        tooManyAttempts: "Demasiados intentos. Espera unos minutos e intenta de nuevo.",
        loginError: "Error al iniciar sesión",
        emailLabel: "Correo electrónico",
        emailPlaceholder: "tu@email.com",
        passwordLabel: "Contraseña",
        forgotPassword: "¿Olvidaste tu contraseña?",
        loggingIn: "Iniciando sesión...",
        noAccount: "¿No tienes cuenta?",
        signUpLink: "Regístrate",
        createAccount: "Crear Cuenta",
        joinSurfCommunity: "Únete a la comunidad de surf",
        registerError: "Error al registrar usuario",
        accountTypeLabel: "Tipo de cuenta",
        studentRole: "Estudiante",
        instructorRole: "Instructor",
        firstNameLabel: "Nombre",
        firstNamePlaceholder: "Juan",
        lastNameLabel: "Apellido",
        lastNamePlaceholder: "Pérez",
        phoneLabel: "Teléfono",
        optionalLabel: "(opcional)",
        confirmPasswordLabel: "Confirmar Contraseña",
        registering: "Registrando...",
        alreadyHaveAccount: "¿Ya tienes cuenta?",
        signInLink: "Inicia sesión",
        // Sidebar & Shared Dashboard Shell
        sidebarMenu: "Menú",
        dashboard: "Panel Principal",
        myClasses: "Mis Clases",
        myBookings: "Mis Reservas",
        availability: "Disponibilidad",
        messages: "Mensajes",
        profile: "Mi Perfil",
        settings: "Configuración",
        adminPanel: "Panel",
        adminUsers: "Usuarios",
        adminInstructors: "Instructores",
        adminLocations: "Ubicaciones",
        notificationsTitle: "Notificaciones",
        notificationsNew: "nuevas",
        notificationsEmpty: "No tienes notificaciones",
        dashboardErrorTitle: "Error en el Dashboard",
        dashboardErrorDesc: "Ha ocurrido un error al cargar esta sección. Por favor, intenta de nuevo.",
        retry: "Reintentar",
        home: "Inicio",
        statusPending: "Pendiente",
        statusConfirmed: "Confirmada",
        statusCancelled: "Cancelada",
        statusCompleted: "Completada",
        statusNoShow: "No Show",
        // Student Dashboard & Bookings Pages
        studentGreeting: "Hola,",
        studentDashboardSubtitle: "Bienvenido a tu panel de estudiante.",
        studentReadyToSurf: "Prepárate para surfear 🏄‍♂️",
        studentCompletedClasses: "Clases Completadas",
        studentTotalSurfHours: "horas de surf totales",
        studentTotalSpent: "Inversión Total",
        studentLearningDesc: "En tu aprendizaje de surf",
        studentNextClass: "Tu Próxima Clase",
        surfInstructor: "Instructor de Surf",
        studentMessageBtn: "Mensaje",
        studentViewDetails: "Ver Detalles",
        studentNoUpcomingTitle: "Sin clases próximas",
        studentNoUpcomingDesc: "¿Listo para volver al agua?",
        studentBookClass: "Reservar Clase",
        studentTipTitle: "Consejo del Día",
        studentTipHeading: "La constancia es clave",
        studentTipBody: "\"El surf no se trata solo de pararse en la tabla, sino de entender el océano. Cada sesión te enseña algo nuevo, incluso si no atrapas la mejor ola del día.\"",
        rateClass: "Calificar Clase ⭐",
        classRated: "Clase Calificada ✅",
        leaveReview: "Dejar Reseña",
        instructorBookingsSubtitle: "Gestiona tus reservas y alumnos",
        classesToday: "Clases Hoy",
        pendingLabel: "Pendientes",
        todaysClasses: "Clases de Hoy",
        chatLabel: "Chat",
        newBookingsAppearHere: "Las nuevas reservas aparecerán aquí",
        // Bookings Page
        bookingsTitle: "Mis Reservas",
        bookingsSubtitle: "Gestiona tus clases de surf",
        upcomingClasses: "Próximas Clases",
        history: "Historial",
        noBookings: "No tienes clases programadas",
        newBooking: "Nueva Reserva 🏄‍♂️",
        chatWithInstructor: "Chat con Instructor",
        cleanCancelled: "Limpiar Canceladas",
        // Messages Page
        messagesTitle: "Mensajes",
        clearAll: "Limpiar Todo",
        deleteChat: "Eliminar historial",
        noMessages: "No hay mensajes",
        startConversation: "Inicia una conversación...",
        // Common
        loading: "Cargando...",
        // Landing Page
        heroTitle: "Encuentra tu",
        heroHighlight: "Instructor de Surf",
        heroSubtitle: "Descubre las mejores olas de El Salvador. Conecta con instructores certificados en El Tunco, El Sunzal, Punta Roca y más.",
        heroBadge: "Surf City - El Salvador 🇸🇻",
        searchInstructors: "Buscar Instructores",
        imInstructor: "Soy Instructor",
        statsClasses: "Clases Impartidas",
        statsInstructors: "Instructores",
        statsRating: "Rating Promedio",
        howItWorksTitle: "¿Cómo Funciona?",
        howItWorksSubtitle: "Tres simples pasos para comenzar tu aventura en el surf",
        step1Title: "1. Busca",
        step1Desc: "Encuentra instructores certificados por ubicación, precio y nivel de experiencia",
        step2Title: "2. Reserva",
        step2Desc: "Elige el horario que mejor te convenga y confirma tu clase al instante",
        step3Title: "3. Surfea",
        step3Desc: "Disfruta de tu clase personalizada y califica tu experiencia",
        beachesBadge: "Surf City El Salvador",
        beachesTitle: "Playas de Surf en El Salvador",
        beachesSubtitle: "Descubre las mejores olas de Centroamérica en nuestras playas de clase mundial",
        exploreBeaches: "Explorar Todas las Playas",
        aiBadge: "Nuevo: AI Surf Advisor",
        aiTitle: "¿No estás seguro de dónde surfear hoy?",
        aiDesc: "Nuestro asistente experto conoce cada rincón de El Salvador. Desde el pronóstico en Punta Roca hasta la mejor pupusería en El Zonte.",
        aiCTA: "Consultar con el Experto",
        aiConsultations: "+500 consultas hoy",
        sunzalCaption: "\"El Sunzal es perfecto hoy para un longboard session. Waves are 3-4ft and glassy.\"",
        finalCTATitle: "¿Listo para Conquistar las Olas de El Salvador?",
        finalCTADesc: "Únete a cientos de surfistas que ya están mejorando su técnica con los mejores instructores de Surf City",
        startNow: "Comenzar Ahora",
        // Booking Modal
        confirmBooking: "Confirmar Reserva",
        reviewDetails: "Revisa los detalles de tu clase antes de confirmar.",
        instructorLabel: "Instructor",
        dateLabel: "Fecha",
        timeLabel: "Hora",
        totalPriceLabel: "Precio Total",
        cancel: "Cancelar",
        confirming: "Confirmando...",
        bookingSuccess: "¡Reserva confirmada exitosamente!",
        bookingError: "Error al crear la reserva. Por favor intenta de nuevo.",
        // Availability Calendar
        selectDate: "Selecciona una fecha",
        schedules: "Horarios",
        noSchedules: "No hay horarios disponibles para esta fecha.",
        selectOtherDate: "Selecciona otra fecha del calendario",
        bookAt: "Reservar",
    },
    en: {
        // Navbar & User Menu
        search: "Search Instructors",
        howItWorks: "How it works",
        advisor: "AI Advisor",
        login: "Login",
        register: "Register",
        toggleMenu: "Toggle menu",
        userMenu: "User menu",
        logout: "Sign Out",
        // Footer
        footerTagline: "Connecting surfers with the best instructors in El Salvador. From El Tunco to Punta Roca, your next wave awaits. 🏄‍♂️🇸🇻",
        footerSurfSpots: "Surf Spots",
        footerPlatform: "Platform",
        becomeInstructor: "Become an Instructor",
        footerSupport: "Support",
        aboutUs: "About Us",
        contact: "Contact",
        terms: "Terms",
        privacy: "Privacy",
        allRightsReserved: "All rights reserved.",
        madeWithLove: "Made with ❤️ for the Salvadoran surf community",
        // Auth (Login & Register)
        welcomeBack: "Welcome back",
        accountCreatedSuccess: "Account created successfully! Please sign in.",
        invalidCredentials: "Invalid credentials",
        tooManyAttempts: "Too many attempts. Wait a few minutes and try again.",
        loginError: "Failed to sign in",
        emailLabel: "Email",
        emailPlaceholder: "you@email.com",
        passwordLabel: "Password",
        forgotPassword: "Forgot your password?",
        loggingIn: "Signing in...",
        noAccount: "Don't have an account?",
        signUpLink: "Sign up",
        createAccount: "Create Account",
        joinSurfCommunity: "Join the surf community",
        registerError: "Failed to create account",
        accountTypeLabel: "Account type",
        studentRole: "Student",
        instructorRole: "Instructor",
        firstNameLabel: "First Name",
        firstNamePlaceholder: "John",
        lastNameLabel: "Last Name",
        lastNamePlaceholder: "Doe",
        phoneLabel: "Phone",
        optionalLabel: "(optional)",
        confirmPasswordLabel: "Confirm Password",
        registering: "Creating account...",
        alreadyHaveAccount: "Already have an account?",
        signInLink: "Sign in",
        // Sidebar & Shared Dashboard Shell
        sidebarMenu: "Menu",
        dashboard: "Dashboard",
        myClasses: "My Classes",
        myBookings: "My Bookings",
        availability: "Availability",
        messages: "Messages",
        profile: "My Profile",
        settings: "Settings",
        adminPanel: "Dashboard",
        adminUsers: "Users",
        adminInstructors: "Instructors",
        adminLocations: "Locations",
        notificationsTitle: "Notifications",
        notificationsNew: "new",
        notificationsEmpty: "You have no notifications",
        dashboardErrorTitle: "Dashboard Error",
        dashboardErrorDesc: "An error occurred while loading this section. Please try again.",
        retry: "Try Again",
        home: "Home",
        statusPending: "Pending",
        statusConfirmed: "Confirmed",
        statusCancelled: "Cancelled",
        statusCompleted: "Completed",
        statusNoShow: "No Show",
        // Student Dashboard & Bookings Pages
        studentGreeting: "Hi,",
        studentDashboardSubtitle: "Welcome to your student dashboard.",
        studentReadyToSurf: "Get ready to surf 🏄‍♂️",
        studentCompletedClasses: "Completed Classes",
        studentTotalSurfHours: "total surf hours",
        studentTotalSpent: "Total Spent",
        studentLearningDesc: "Toward your surf journey",
        studentNextClass: "Your Next Class",
        surfInstructor: "Surf Instructor",
        studentMessageBtn: "Message",
        studentViewDetails: "View Details",
        studentNoUpcomingTitle: "No upcoming classes",
        studentNoUpcomingDesc: "Ready to get back in the water?",
        studentBookClass: "Book a Class",
        studentTipTitle: "Tip of the Day",
        studentTipHeading: "Consistency is key",
        studentTipBody: "\"Surfing isn't just about standing up on the board, it's about reading the ocean. Every session teaches you something new, even if you don't catch the best wave of the day.\"",
        rateClass: "Rate Class ⭐",
        classRated: "Class Rated ✅",
        leaveReview: "Leave a Review",
        instructorBookingsSubtitle: "Manage your bookings and students",
        classesToday: "Classes Today",
        pendingLabel: "Pending",
        todaysClasses: "Today's Classes",
        chatLabel: "Chat",
        newBookingsAppearHere: "New bookings will appear here",
        // Bookings Page
        bookingsTitle: "My Bookings",
        bookingsSubtitle: "Manage your surf lessons",
        upcomingClasses: "Upcoming Classes",
        history: "History",
        noBookings: "No classes scheduled",
        newBooking: "New Booking 🏄‍♂️",
        chatWithInstructor: "Chat with Instructor",
        cleanCancelled: "Clear Cancelled",
        // Messages Page
        messagesTitle: "Messages",
        clearAll: "Clear All",
        deleteChat: "Delete chat history",
        noMessages: "No messages",
        startConversation: "Start a conversation...",
        // Common
        loading: "Loading...",
        // Landing Page
        heroTitle: "Find your",
        heroHighlight: "Surf Instructor",
        heroSubtitle: "Discover the best waves in El Salvador. Connect with certified instructors in El Tunco, El Sunzal, Punta Roca, and more.",
        heroBadge: "Surf City - El Salvador 🇸🇻",
        searchInstructors: "Search Instructors",
        imInstructor: "I'm an Instructor",
        statsClasses: "Lessons Given",
        statsInstructors: "Instructores", // Kept somewhat spanish or "Instructors"
        statsRating: "Average Rating",
        howItWorksTitle: "How it Works?",
        howItWorksSubtitle: "Three simple steps to start your surf adventure",
        step1Title: "1. Search",
        step1Desc: "Find certified instructors by location, price, and experience level",
        step2Title: "2. Book",
        step2Desc: "Choose the time that suits you best and confirm your lesson instantly",
        step3Title: "3. Surf",
        step3Desc: "Enjoy your personalized lesson and rate your experience",
        beachesBadge: "Surf City El Salvador",
        beachesTitle: "Surf Beaches in El Salvador",
        beachesSubtitle: "Discover Central America's best waves on our world-class beaches",
        exploreBeaches: "Explore All Beaches",
        aiBadge: "New: AI Surf Advisor",
        aiTitle: "Not sure where to surf today?",
        aiDesc: "Our expert assistant knows every corner of El Salvador. From the forecast at Punta Roca to the best pupusería in El Zonte.",
        aiCTA: "Ask the Expert",
        aiConsultations: "+500 daily consultations",
        sunzalCaption: "\"El Sunzal is perfect today for a longboard session. Waves are 3-4ft and glassy.\"",
        finalCTATitle: "Ready to Conquer El Salvador's Waves?",
        finalCTADesc: "Join hundreds of surfers improving their technique with Surf City's best instructors",
        startNow: "Start Now",
        // Booking Modal
        confirmBooking: "Confirm Booking",
        reviewDetails: "Review your lesson details before confirming.",
        instructorLabel: "Instructor",
        dateLabel: "Date",
        timeLabel: "Time",
        totalPriceLabel: "Total Price",
        cancel: "Cancel",
        confirming: "Confirming...",
        bookingSuccess: "Booking confirmed successfully!",
        bookingError: "Error creating booking. Please try again.",
        // Availability Calendar
        selectDate: "Select a date",
        schedules: "Schedules",
        noSchedules: "No schedules available for this date.",
        selectOtherDate: "Select another date from the calendar",
        bookAt: "Book at",
    },
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

function subscribeLanguage(onChange: () => void) {
    window.addEventListener("storage", onChange)
    window.addEventListener("surf-language-change", onChange)
    return () => {
        window.removeEventListener("storage", onChange)
        window.removeEventListener("surf-language-change", onChange)
    }
}

function readLanguage(): Language {
    return localStorage.getItem("surf-app-lang") === "es" ? "es" : "en"
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
    const language = useSyncExternalStore(subscribeLanguage, readLanguage, () => "en" as Language)

    const handleSetLanguage = (lang: Language) => {
        localStorage.setItem("surf-app-lang", lang)
        window.dispatchEvent(new Event("surf-language-change"))
    }

    const t = (key: string) => {
        return translations[language][key] || key
    }

    return (
        <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    )
}

export const useLanguage = () => {
    const context = useContext(LanguageContext)
    if (!context) throw new Error("useLanguage must be used within a LanguageProvider")
    return context
}
