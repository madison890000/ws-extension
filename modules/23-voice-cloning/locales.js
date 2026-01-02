/**
 * Voice Cloning Module - Locales
 * Multi-language support for voice cloning
 */

(function() {
    'use strict';

    const translations = {
        en: {
            moduleTitle: 'Voice Cloning',
            description: 'Clone your voice to create personalized audio messages',
            
            // UI Labels
            createVoice: 'Create Voice Clone',
            voiceList: 'My Voice Clones',
            voiceName: 'Voice Name',
            uploadSamples: 'Upload Audio Samples',
            sampleCount: 'Audio Samples',
            recordingSample: 'Recording Sample {num}',
            minSamples: 'Minimum {count} samples required',
            maxSamples: 'Maximum {count} samples allowed',
            sampleDuration: 'Duration: {duration}s',
            status: 'Status',
            actions: 'Actions',
            
            // Status
            training: 'Training',
            ready: 'Ready',
            failed: 'Failed',
            processing: 'Processing',
            
            // Buttons
            create: 'Create Clone',
            cancel: 'Cancel',
            delete: 'Delete',
            use: 'Use Voice',
            record: 'Record',
            stopRecording: 'Stop Recording',
            upload: 'Upload',
            preview: 'Preview',
            
            // Messages
            voiceCreated: 'Voice clone created successfully!',
            voiceDeleted: 'Voice clone deleted successfully!',
            training: 'Training voice model... This may take a few minutes',
            trainingComplete: 'Voice training completed!',
            error: 'Error',
            errorCreating: 'Failed to create voice clone',
            errorDeleting: 'Failed to delete voice clone',
            enterNameError: 'Please enter a voice name',
            uploadSamplesError: 'Please upload at least {count} audio samples',
            sampleTooShort: 'Audio sample too short (minimum {duration}s)',
            sampleTooLong: 'Audio sample too long (maximum {duration}s)',
            invalidFormat: 'Invalid audio format. Supported: MP3, WAV, M4A',
            
            // Instructions
            instructions: 'Instructions',
            step1: '1. Give your voice clone a name',
            step2: '2. Record or upload 3-10 audio samples (5-30 seconds each)',
            step3: '3. Speak clearly and naturally',
            step4: '4. Use different sentences for better quality',
            step5: '5. Wait for training to complete',
            
            // List
            noVoices: 'No voice clones yet',
            createFirst: 'Create your first voice clone to get started',
            
            // Confirmation
            deleteConfirm: 'Are you sure you want to delete this voice clone?'
        },
        
        es: {
            moduleTitle: 'Clonación de Voz',
            description: 'Clona tu voz para crear mensajes de audio personalizados',
            
            createVoice: 'Crear Clon de Voz',
            voiceList: 'Mis Clones de Voz',
            voiceName: 'Nombre de Voz',
            uploadSamples: 'Subir Muestras de Audio',
            sampleCount: 'Muestras de Audio',
            recordingSample: 'Grabando Muestra {num}',
            minSamples: 'Se requieren mínimo {count} muestras',
            maxSamples: 'Máximo {count} muestras permitidas',
            sampleDuration: 'Duración: {duration}s',
            status: 'Estado',
            actions: 'Acciones',
            
            training: 'Entrenando',
            ready: 'Listo',
            failed: 'Fallido',
            processing: 'Procesando',
            
            create: 'Crear Clon',
            cancel: 'Cancelar',
            delete: 'Eliminar',
            use: 'Usar Voz',
            record: 'Grabar',
            stopRecording: 'Detener Grabación',
            upload: 'Subir',
            preview: 'Vista Previa',
            
            voiceCreated: '¡Clon de voz creado exitosamente!',
            voiceDeleted: '¡Clon de voz eliminado exitosamente!',
            training: 'Entrenando modelo de voz... Esto puede tomar unos minutos',
            trainingComplete: '¡Entrenamiento de voz completado!',
            error: 'Error',
            errorCreating: 'Error al crear clon de voz',
            errorDeleting: 'Error al eliminar clon de voz',
            enterNameError: 'Por favor ingrese un nombre de voz',
            uploadSamplesError: 'Por favor suba al menos {count} muestras de audio',
            sampleTooShort: 'Muestra de audio demasiado corta (mínimo {duration}s)',
            sampleTooLong: 'Muestra de audio demasiado larga (máximo {duration}s)',
            invalidFormat: 'Formato de audio inválido. Soportados: MP3, WAV, M4A',
            
            instructions: 'Instrucciones',
            step1: '1. Dale un nombre a tu clon de voz',
            step2: '2. Graba o sube 3-10 muestras de audio (5-30 segundos cada una)',
            step3: '3. Habla clara y naturalmente',
            step4: '4. Usa diferentes frases para mejor calidad',
            step5: '5. Espera a que complete el entrenamiento',
            
            noVoices: 'Aún no hay clones de voz',
            createFirst: 'Crea tu primer clon de voz para comenzar',
            
            deleteConfirm: '¿Está seguro de eliminar este clon de voz?'
        },
        
        fr: {
            moduleTitle: 'Clonage de Voix',
            description: 'Clonez votre voix pour créer des messages audio personnalisés',
            
            createVoice: 'Créer un Clone Vocal',
            voiceList: 'Mes Clones Vocaux',
            voiceName: 'Nom de Voix',
            uploadSamples: 'Télécharger des Échantillons Audio',
            sampleCount: 'Échantillons Audio',
            recordingSample: 'Enregistrement Échantillon {num}',
            minSamples: 'Minimum {count} échantillons requis',
            maxSamples: 'Maximum {count} échantillons autorisés',
            sampleDuration: 'Durée: {duration}s',
            status: 'Statut',
            actions: 'Actions',
            
            training: 'Entraînement',
            ready: 'Prêt',
            failed: 'Échec',
            processing: 'Traitement',
            
            create: 'Créer Clone',
            cancel: 'Annuler',
            delete: 'Supprimer',
            use: 'Utiliser Voix',
            record: 'Enregistrer',
            stopRecording: 'Arrêter Enregistrement',
            upload: 'Télécharger',
            preview: 'Aperçu',
            
            voiceCreated: 'Clone vocal créé avec succès!',
            voiceDeleted: 'Clone vocal supprimé avec succès!',
            training: 'Entraînement du modèle vocal... Cela peut prendre quelques minutes',
            trainingComplete: 'Entraînement vocal terminé!',
            error: 'Erreur',
            errorCreating: 'Échec de création du clone vocal',
            errorDeleting: 'Échec de suppression du clone vocal',
            enterNameError: 'Veuillez entrer un nom de voix',
            uploadSamplesError: 'Veuillez télécharger au moins {count} échantillons audio',
            sampleTooShort: 'Échantillon audio trop court (minimum {duration}s)',
            sampleTooLong: 'Échantillon audio trop long (maximum {duration}s)',
            invalidFormat: 'Format audio invalide. Supportés: MP3, WAV, M4A',
            
            instructions: 'Instructions',
            step1: '1. Donnez un nom à votre clone vocal',
            step2: '2. Enregistrez ou téléchargez 3-10 échantillons audio (5-30 secondes chacun)',
            step3: '3. Parlez clairement et naturellement',
            step4: '4. Utilisez différentes phrases pour une meilleure qualité',
            step5: '5. Attendez la fin de l\'entraînement',
            
            noVoices: 'Pas encore de clones vocaux',
            createFirst: 'Créez votre premier clone vocal pour commencer',
            
            deleteConfirm: 'Êtes-vous sûr de vouloir supprimer ce clone vocal?'
        },
        
        pt_BR: {
            moduleTitle: 'Clonagem de Voz',
            description: 'Clone sua voz para criar mensagens de áudio personalizadas',
            
            createVoice: 'Criar Clone de Voz',
            voiceList: 'Meus Clones de Voz',
            voiceName: 'Nome da Voz',
            uploadSamples: 'Enviar Amostras de Áudio',
            sampleCount: 'Amostras de Áudio',
            recordingSample: 'Gravando Amostra {num}',
            minSamples: 'Mínimo {count} amostras necessárias',
            maxSamples: 'Máximo {count} amostras permitidas',
            sampleDuration: 'Duração: {duration}s',
            status: 'Status',
            actions: 'Ações',
            
            training: 'Treinando',
            ready: 'Pronto',
            failed: 'Falhou',
            processing: 'Processando',
            
            create: 'Criar Clone',
            cancel: 'Cancelar',
            delete: 'Excluir',
            use: 'Usar Voz',
            record: 'Gravar',
            stopRecording: 'Parar Gravação',
            upload: 'Enviar',
            preview: 'Pré-visualizar',
            
            voiceCreated: 'Clone de voz criado com sucesso!',
            voiceDeleted: 'Clone de voz excluído com sucesso!',
            training: 'Treinando modelo de voz... Isso pode levar alguns minutos',
            trainingComplete: 'Treinamento de voz concluído!',
            error: 'Erro',
            errorCreating: 'Falha ao criar clone de voz',
            errorDeleting: 'Falha ao excluir clone de voz',
            enterNameError: 'Por favor digite um nome para a voz',
            uploadSamplesError: 'Por favor envie pelo menos {count} amostras de áudio',
            sampleTooShort: 'Amostra de áudio muito curta (mínimo {duration}s)',
            sampleTooLong: 'Amostra de áudio muito longa (máximo {duration}s)',
            invalidFormat: 'Formato de áudio inválido. Suportados: MP3, WAV, M4A',
            
            instructions: 'Instruções',
            step1: '1. Dê um nome ao seu clone de voz',
            step2: '2. Grave ou envie 3-10 amostras de áudio (5-30 segundos cada)',
            step3: '3. Fale claramente e naturalmente',
            step4: '4. Use frases diferentes para melhor qualidade',
            step5: '5. Aguarde o treinamento ser concluído',
            
            noVoices: 'Ainda não há clones de voz',
            createFirst: 'Crie seu primeiro clone de voz para começar',
            
            deleteConfirm: 'Tem certeza que deseja excluir este clone de voz?'
        }
    };

    // Expose translations
    window.VoiceCloningLocales = translations;
    
    // Helper function to get current locale
    window.getVoiceCloningLocale = function() {
        const lang = navigator.language.split('-')[0];
        return translations[lang] || translations['en'];
    };

})();

