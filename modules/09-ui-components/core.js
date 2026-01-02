/**
 * 09-ui-components - 核心逻辑
 */

(function(window) {
    'use strict';

    window.UIComponentsCore = {
        initialized: false,

        init() {
            if (this.initialized) return;
            this.initialized = true;
        },

        createButton(config) {
            const { text, className, onClick } = config;
            const button = document.createElement('button');
            button.className = className || 'btn btn-primary';
            button.textContent = text;
            if (onClick) button.addEventListener('click', onClick);
            return button;
        },

        createModal(config) {
            const { title, content } = config;
            const modal = document.createElement('div');
            modal.className = 'modal';
            modal.innerHTML = `<h3>${title}</h3><div>${content}</div>`;
            return modal;
        },

        createCard(config) {
            const { title, content } = config;
            const card = document.createElement('div');
            card.className = 'card';
            card.innerHTML = `<h5>${title}</h5><p>${content}</p>`;
            return card;
        }
    };

})(window);

