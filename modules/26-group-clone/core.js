/**
 * Group Clone Module - Core Logic
 */

(function() {
    'use strict';

    class GroupCloneCore {
        constructor() {
            this.initialized = false;
        }

        async init() {
            if (this.initialized) return;
            this.initialized = true;
        }

        /**
         * Extract invite code from link
         */
        extractInviteCode(link) {
            const match = link.match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/);
            return match ? match[1] : null;
        }

        /**
         * Clone a group
         */
        async cloneGroup(inviteLink, options = {}) {
            try {
                const inviteCode = this.extractInviteCode(inviteLink);
                if (!inviteCode) {
                    throw new Error('Invalid invite link');
                }

                // Join the original group first
                await window.WUPE.group.joinViaLink(inviteCode);
                
                // Wait for group to load
                await this.sleep(2000);
                
                // Get group info
                const groupId = await this.getGroupIdFromInvite(inviteCode);
                const chat = await window.WUPE.chat.getChat(groupId);
                
                // 🔧 修复：安全判断群组，避免触发getter递归
                const chatId = chat?.id?._serialized || chat?.id;
                const isGroupChat = String(chatId).includes('@g.us');
                
                if (!chat || !isGroupChat) {
                    throw new Error('Failed to get group info');
                }

                // Create new group
                const newGroupName = options.name || `${chat.name} (Clone)`;
                const participants = options.members || [];
                
                const newGroup = await window.WUPE.group.create(newGroupName, participants);
                
                // Clone description
                if (options.cloneDescription && chat.description) {
                    await window.WUPE.group.setDescription(newGroup.id, chat.description);
                }
                
                // Clone image
                if (options.cloneImage && chat.profilePicThumb) {
                    try {
                        const imageData = await this.getGroupImage(chat.id);
                        if (imageData) {
                            await window.WUPE.group.setProfilePic(newGroup.id, imageData);
                        }
                    } catch (err) {
                        console.warn('Failed to clone image:', err);
                    }
                }
                
                // Add members if cloning members
                if (options.cloneMembers) {
                    const members = await window.WUPE.wa.getParticipants(chat.id);
                    const memberIds = members
                        .filter(m => !m.isAdmin)
                        .map(m => m.id._serialized)
                        .slice(0, 50); // Limit to 50 members at a time
                    
                    if (memberIds.length > 0) {
                        await window.WUPE.group.addParticipants(newGroup.id, memberIds);
                    }
                }
                
                return {
                    success: true,
                    newGroup: newGroup,
                    originalGroup: chat
                };
                
            } catch (error) {
                console.error('Failed to clone group:', error);
                return {
                    success: false,
                    error: error.message
                };
            }
        }

        /**
         * Join multiple groups
         */
        async batchJoinGroups(links, delay = 3) {
            const results = [];
            
            for (let i = 0; i < links.length; i++) {
                const link = links[i].trim();
                if (!link) continue;
                
                try {
                    const inviteCode = this.extractInviteCode(link);
                    if (!inviteCode) {
                        results.push({
                            link: link,
                            success: false,
                            error: 'Invalid link'
                        });
                        continue;
                    }
                    
                    await window.WUPE.group.joinViaLink(inviteCode);
                    
                    results.push({
                        link: link,
                        success: true,
                        inviteCode: inviteCode
                    });
                    
                    // Delay between joins
                    if (i < links.length - 1) {
                        await this.sleep(delay * 1000);
                    }
                    
                } catch (error) {
                    results.push({
                        link: link,
                        success: false,
                        error: error.message
                    });
                }
            }
            
            return results;
        }

        /**
         * Get group ID from invite code
         */
        async getGroupIdFromInvite(inviteCode) {
            // This is a simplified implementation
            // In real scenario, you'd need to query WhatsApp Web's API
            const groups = await window.WUPE.chat.getChats();
            // 🔧 修复：安全判断群组，避免触发getter递归
            const recentGroup = groups.find(g => {
                const chatId = g?.id?._serialized || g?.id;
                return String(chatId).includes('@g.us');
            });
            return recentGroup ? recentGroup.id : null;
        }

        /**
         * Get group profile image
         */
        async getGroupImage(groupId) {
            try {
                const chat = await window.WUPE.chat.getChat(groupId);
                if (chat && chat.profilePicThumb) {
                    return chat.profilePicThumb;
                }
                return null;
            } catch (error) {
                console.error('Failed to get group image:', error);
                return null;
            }
        }

        /**
         * Sleep utility
         */
        sleep(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }
    }

    window.GroupCloneCore = GroupCloneCore;

})();

