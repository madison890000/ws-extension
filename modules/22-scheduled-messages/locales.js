/**
 * Scheduled Messages Module - Locales
 * Multi-language support for scheduled messages
 */

(function() {
    'use strict';

    // Define translations
    const translations = {
        en: {
            moduleTitle: 'Scheduled Messages',
            description: 'Schedule messages to be sent at a specific time',
            
            // UI Labels
            createSchedule: 'Create Schedule',
            editSchedule: 'Edit Schedule',
            scheduleList: 'Scheduled Messages',
            messageContent: 'Message Content',
            selectRecipient: 'Select Recipient',
            scheduleDate: 'Schedule Date',
            scheduleTime: 'Schedule Time',
            selectContact: 'Select Contact',
            selectGroup: 'Select Group',
            messageType: 'Message Type',
            textMessage: 'Text Message',
            imageMessage: 'Image Message',
            videoMessage: 'Video Message',
            documentMessage: 'Document Message',
            
            // Buttons
            schedule: 'Schedule',
            cancel: 'Cancel',
            delete: 'Delete',
            edit: 'Edit',
            save: 'Save',
            
            // Recurring Options
            recurringType: 'Recurring Type',
            oneTime: 'One-time',
            everyDay: 'Every Day',
            everyWeek: 'Every Week',
            everyMonth: 'Every Month',
            weekdaysOnly: 'Weekdays Only',
            custom: 'Custom',
            selectDays: 'Select Days',
            customInterval: 'Custom Interval',
            interval: 'Interval',
            hours: 'Hours',
            days: 'Days',
            weeks: 'Weeks',
            months: 'Months',
            dayNames: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
            dayNamesShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
            every: 'Every',
            
            // Messages
            scheduleCreated: 'Message scheduled successfully!',
            scheduleUpdated: 'Schedule updated successfully!',
            scheduleDeleted: 'Schedule deleted successfully!',
            messageSent: 'Scheduled message sent!',
            error: 'Error',
            errorCreating: 'Error creating schedule',
            errorUpdating: 'Error updating schedule',
            errorDeleting: 'Error deleting schedule',
            selectRecipientError: 'Please select a recipient',
            selectDateTimeError: 'Please select date and time',
            enterMessageError: 'Please enter a message',
            pastDateError: 'Cannot schedule message in the past',
            
            // Status
            pending: 'Pending',
            sent: 'Sent',
            failed: 'Failed',
            cancelled: 'Cancelled',
            
            // List headers
            recipient: 'Recipient',
            message: 'Message',
            scheduledFor: 'Scheduled For',
            status: 'Status',
            actions: 'Actions',
            noSchedules: 'No scheduled messages',
            
            // Confirmation
            deleteConfirm: 'Are you sure you want to delete this schedule?',
            cancelConfirm: 'Are you sure you want to cancel this schedule?'
        },
        
        es: {
            moduleTitle: 'Mensajes Programados',
            description: 'Programar mensajes para enviar en un momento específico',
            
            createSchedule: 'Crear Programación',
            editSchedule: 'Editar Programación',
            scheduleList: 'Mensajes Programados',
            messageContent: 'Contenido del Mensaje',
            selectRecipient: 'Seleccionar Destinatario',
            scheduleDate: 'Fecha de Programación',
            scheduleTime: 'Hora de Programación',
            selectContact: 'Seleccionar Contacto',
            selectGroup: 'Seleccionar Grupo',
            messageType: 'Tipo de Mensaje',
            textMessage: 'Mensaje de Texto',
            imageMessage: 'Mensaje de Imagen',
            videoMessage: 'Mensaje de Video',
            documentMessage: 'Mensaje de Documento',
            
            schedule: 'Programar',
            cancel: 'Cancelar',
            delete: 'Eliminar',
            edit: 'Editar',
            save: 'Guardar',
            
            scheduleCreated: '¡Mensaje programado exitosamente!',
            scheduleUpdated: '¡Programación actualizada exitosamente!',
            scheduleDeleted: '¡Programación eliminada exitosamente!',
            messageSent: '¡Mensaje programado enviado!',
            error: 'Error',
            errorCreating: 'Error al crear programación',
            errorUpdating: 'Error al actualizar programación',
            errorDeleting: 'Error al eliminar programación',
            selectRecipientError: 'Por favor seleccione un destinatario',
            selectDateTimeError: 'Por favor seleccione fecha y hora',
            enterMessageError: 'Por favor ingrese un mensaje',
            pastDateError: 'No se puede programar mensaje en el pasado',
            
            pending: 'Pendiente',
            sent: 'Enviado',
            failed: 'Fallido',
            cancelled: 'Cancelado',
            
            recipient: 'Destinatario',
            message: 'Mensaje',
            scheduledFor: 'Programado Para',
            status: 'Estado',
            actions: 'Acciones',
            noSchedules: 'No hay mensajes programados',
            
            deleteConfirm: '¿Está seguro de eliminar esta programación?',
            cancelConfirm: '¿Está seguro de cancelar esta programación?'
        },
        
        fr: {
            moduleTitle: 'Messages Programmés',
            description: 'Programmer des messages à envoyer à une heure spécifique',
            
            createSchedule: 'Créer une Programmation',
            editSchedule: 'Modifier la Programmation',
            scheduleList: 'Messages Programmés',
            messageContent: 'Contenu du Message',
            selectRecipient: 'Sélectionner le Destinataire',
            scheduleDate: 'Date de Programmation',
            scheduleTime: 'Heure de Programmation',
            selectContact: 'Sélectionner un Contact',
            selectGroup: 'Sélectionner un Groupe',
            messageType: 'Type de Message',
            textMessage: 'Message Texte',
            imageMessage: 'Message Image',
            videoMessage: 'Message Vidéo',
            documentMessage: 'Message Document',
            
            schedule: 'Programmer',
            cancel: 'Annuler',
            delete: 'Supprimer',
            edit: 'Modifier',
            save: 'Enregistrer',
            
            scheduleCreated: 'Message programmé avec succès!',
            scheduleUpdated: 'Programmation mise à jour avec succès!',
            scheduleDeleted: 'Programmation supprimée avec succès!',
            messageSent: 'Message programmé envoyé!',
            error: 'Erreur',
            errorCreating: 'Erreur lors de la création de la programmation',
            errorUpdating: 'Erreur lors de la mise à jour de la programmation',
            errorDeleting: 'Erreur lors de la suppression de la programmation',
            selectRecipientError: 'Veuillez sélectionner un destinataire',
            selectDateTimeError: 'Veuillez sélectionner la date et l\'heure',
            enterMessageError: 'Veuillez entrer un message',
            pastDateError: 'Impossible de programmer un message dans le passé',
            
            pending: 'En attente',
            sent: 'Envoyé',
            failed: 'Échoué',
            cancelled: 'Annulé',
            
            recipient: 'Destinataire',
            message: 'Message',
            scheduledFor: 'Programmé Pour',
            status: 'Statut',
            actions: 'Actions',
            noSchedules: 'Aucun message programmé',
            
            deleteConfirm: 'Êtes-vous sûr de vouloir supprimer cette programmation?',
            cancelConfirm: 'Êtes-vous sûr de vouloir annuler cette programmation?'
        },
        
        pt_BR: {
            moduleTitle: 'Mensagens Agendadas',
            description: 'Agendar mensagens para enviar em um horário específico',
            
            createSchedule: 'Criar Agendamento',
            editSchedule: 'Editar Agendamento',
            scheduleList: 'Mensagens Agendadas',
            messageContent: 'Conteúdo da Mensagem',
            selectRecipient: 'Selecionar Destinatário',
            scheduleDate: 'Data de Agendamento',
            scheduleTime: 'Hora de Agendamento',
            selectContact: 'Selecionar Contato',
            selectGroup: 'Selecionar Grupo',
            messageType: 'Tipo de Mensagem',
            textMessage: 'Mensagem de Texto',
            imageMessage: 'Mensagem de Imagem',
            videoMessage: 'Mensagem de Vídeo',
            documentMessage: 'Mensagem de Documento',
            
            schedule: 'Agendar',
            cancel: 'Cancelar',
            delete: 'Excluir',
            edit: 'Editar',
            save: 'Salvar',
            
            scheduleCreated: 'Mensagem agendada com sucesso!',
            scheduleUpdated: 'Agendamento atualizado com sucesso!',
            scheduleDeleted: 'Agendamento excluído com sucesso!',
            messageSent: 'Mensagem agendada enviada!',
            error: 'Erro',
            errorCreating: 'Erro ao criar agendamento',
            errorUpdating: 'Erro ao atualizar agendamento',
            errorDeleting: 'Erro ao excluir agendamento',
            selectRecipientError: 'Por favor selecione um destinatário',
            selectDateTimeError: 'Por favor selecione data e hora',
            enterMessageError: 'Por favor digite uma mensagem',
            pastDateError: 'Não é possível agendar mensagem no passado',
            
            pending: 'Pendente',
            sent: 'Enviado',
            failed: 'Falhou',
            cancelled: 'Cancelado',
            
            recipient: 'Destinatário',
            message: 'Mensagem',
            scheduledFor: 'Agendado Para',
            status: 'Status',
            actions: 'Ações',
            noSchedules: 'Nenhuma mensagem agendada',
            
            deleteConfirm: 'Tem certeza que deseja excluir este agendamento?',
            cancelConfirm: 'Tem certeza que deseja cancelar este agendamento?'
        }
    };

    // Expose translations
    window.ScheduledMessagesLocales = translations;
    
    // Helper function to get current locale
    window.getScheduledMessagesLocale = function() {
        const lang = navigator.language.split('-')[0];
        return translations[lang] || translations['en'];
    };

})();

