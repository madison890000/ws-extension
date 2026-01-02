/**
 * 07-multimedia - 多媒体处理模块
 * 多语言文本定义
 */

(function(window) {
    'use strict';

    window.MultimediaLocales = {
        // 模块标题
        moduleTitle: {
            en: 'Multimedia Handler',
            fr: 'Gestionnaire multimédia',
            es: 'Gestor multimedia',
            pt: 'Gerenciador de mídia'
        },

        // 文件类型
        image: {
            en: 'Image',
            fr: 'Image',
            es: 'Imagen',
            pt: 'Imagem'
        },

        video: {
            en: 'Video',
            fr: 'Vidéo',
            es: 'Video',
            pt: 'Vídeo'
        },

        audio: {
            en: 'Audio',
            fr: 'Audio',
            es: 'Audio',
            pt: 'Áudio'
        },

        document: {
            en: 'Document',
            fr: 'Document',
            es: 'Documento',
            pt: 'Documento'
        },

        // 操作
        upload: {
            en: 'Upload',
            fr: 'Télécharger',
            es: 'Subir',
            pt: 'Enviar'
        },

        compress: {
            en: 'Compress',
            fr: 'Compresser',
            es: 'Comprimir',
            pt: 'Comprimir'
        },

        preview: {
            en: 'Preview',
            fr: 'Aperçu',
            es: 'Vista previa',
            pt: 'Visualizar'
        },

        remove: {
            en: 'Remove',
            fr: 'Supprimer',
            es: 'Eliminar',
            pt: 'Remover'
        },

        // 消息
        uploadingFile: {
            en: 'Uploading file...',
            fr: 'Téléchargement du fichier...',
            es: 'Subiendo archivo...',
            pt: 'Enviando arquivo...'
        },

        compressingImage: {
            en: 'Compressing image...',
            fr: 'Compression de l\'image...',
            es: 'Comprimiendo imagen...',
            pt: 'Comprimindo imagem...'
        },

        fileTooBig: {
            en: 'File size exceeds the limit',
            fr: 'La taille du fichier dépasse la limite',
            es: 'El tamaño del archivo excede el límite',
            pt: 'O tamanho do arquivo excede o limite'
        },

        unsupportedFileType: {
            en: 'Unsupported file type',
            fr: 'Type de fichier non pris en charge',
            es: 'Tipo de archivo no compatible',
            pt: 'Tipo de arquivo não suportado'
        },

        uploadSuccess: {
            en: 'File uploaded successfully',
            fr: 'Fichier téléchargé avec succès',
            es: 'Archivo subido exitosamente',
            pt: 'Arquivo enviado com sucesso'
        },

        uploadFailed: {
            en: 'Failed to upload file',
            fr: 'Échec du téléchargement du fichier',
            es: 'Error al subir el archivo',
            pt: 'Falha ao enviar arquivo'
        }
    };

    // 获取当前语言的文本
    window.getMultimediaText = function(key) {
        const currentLang = window.getCurrentLanguage ? window.getCurrentLanguage() : 'en';
        return MultimediaLocales[key] ? MultimediaLocales[key][currentLang] || MultimediaLocales[key]['en'] : key;
    };


})(window);

