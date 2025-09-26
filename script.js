class EventCalendar {
    constructor() {
        this.events = JSON.parse(localStorage.getItem('events')) || [];
        this.currentDate = new Date();
        this.editingEventId = null;
        
        this.initializeElements();
        this.setupEventListeners();
        this.renderCalendar();
        this.renderEvents();
        this.checkNotificationPermission();
        
        this.checkEventNotifications();
    }
    
    initializeElements() {
        this.currentMonthElement = document.getElementById('current-month');
        this.calendarDaysElement = document.getElementById('calendar-days');
        this.prevMonthButton = document.getElementById('prev-month');
        this.nextMonthButton = document.getElementById('next-month');
        
        this.eventsListElement = document.getElementById('events-list');
        this.addEventButton = document.getElementById('add-event-btn');
        
        this.modal = document.getElementById('event-modal');
        this.modalTitle = document.getElementById('modal-title');
        this.eventForm = document.getElementById('event-form');
        this.eventTitleInput = document.getElementById('event-title');
        this.eventDescriptionInput = document.getElementById('event-description');
        this.eventDateInput = document.getElementById('event-date');
        this.eventTimeInput = document.getElementById('event-time');
        this.eventNotificationInput = document.getElementById('event-notification');
        this.closeModalButton = document.querySelector('.close');
        this.cancelEventButton = document.getElementById('cancel-event');
        
        this.notificationPermission = document.getElementById('notification-permission');
        this.allowNotificationsButton = document.getElementById('allow-notifications');
        this.denyNotificationsButton = document.getElementById('deny-notifications');
    }
    
    setupEventListeners() {
        this.prevMonthButton.addEventListener('click', () => this.changeMonth(-1));
        this.nextMonthButton.addEventListener('click', () => this.changeMonth(1));
        
        this.addEventButton.addEventListener('click', () => this.openAddEventModal());
        
        this.closeModalButton.addEventListener('click', () => this.closeModal());
        this.cancelEventButton.addEventListener('click', () => this.closeModal());
        this.eventForm.addEventListener('submit', (e) => this.saveEvent(e));
        
        window.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.closeModal();
            }
        });
        
        this.allowNotificationsButton.addEventListener('click', () => this.requestNotificationPermission());
        this.denyNotificationsButton.addEventListener('click', () => this.hideNotificationPermission());
    }
    
    changeMonth(change) {
        this.currentDate.setMonth(this.currentDate.getMonth() + change);
        this.renderCalendar();
    }
    
    renderCalendar() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        this.currentMonthElement.textContent = this.currentDate.toLocaleDateString('en-US', {
            month: 'long',
            year: 'numeric'
        });
        
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        
        const startingDay = firstDay.getDay();
        
        this.calendarDaysElement.innerHTML = '';
        
        for (let i = 0; i < startingDay; i++) {
            const emptyDay = document.createElement('div');
            emptyDay.classList.add('calendar-day', 'other-month');
            this.calendarDaysElement.appendChild(emptyDay);
        }
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        for (let day = 1; day <= daysInMonth; day++) {
            const dayElement = document.createElement('div');
            dayElement.classList.add('calendar-day');
            
            const date = new Date(year, month, day);
            if (date.getTime() === today.getTime()) {
                dayElement.classList.add('today');
            }
            
            const dayEvents = this.getEventsForDate(date);
            if (dayEvents.length > 0) {
                dayElement.classList.add('has-events');
            }
            
            const dayNumber = document.createElement('div');
            dayNumber.classList.add('day-number');
            dayNumber.textContent = day;
            dayElement.appendChild(dayNumber);
            
            if (dayEvents.length > 0) {
                const eventIndicator = document.createElement('div');
                eventIndicator.classList.add('event-indicator');
                eventIndicator.textContent = `${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''}`;
                dayElement.appendChild(eventIndicator);
            }
            
            dayElement.addEventListener('click', () => this.viewEventsForDate(date));
            
            this.calendarDaysElement.appendChild(dayElement);
        }
    }
    
    getEventsForDate(date) {
        return this.events.filter(event => {
            const eventDate = new Date(event.date);
            return eventDate.toDateString() === date.toDateString();
        });
    }
    
    viewEventsForDate(date) {
        const dateEvents = this.getEventsForDate(date);
        
        if (dateEvents.length > 0) {
            this.renderEvents(dateEvents);
            document.querySelector('.events-section').scrollIntoView({ behavior: 'smooth' });
        } else {
            this.openAddEventModal(date);
        }
    }
    
    openAddEventModal(date = null) {
        this.editingEventId = null;
        this.modalTitle.textContent = 'Add New Event';
        this.eventForm.reset();
        
        if (date) {
            const formattedDate = date.toISOString().split('T')[0];
            this.eventDateInput.value = formattedDate;
        } else {
            this.eventDateInput.value = '';
        }
        
        this.modal.style.display = 'block';
    }
    
    openEditEventModal(eventId) {
        const event = this.events.find(e => e.id === eventId);
        if (!event) return;
        
        this.editingEventId = eventId;
        this.modalTitle.textContent = 'Edit Event';
        
        this.eventTitleInput.value = event.title;
        this.eventDescriptionInput.value = event.description || '';
        
        const eventDate = new Date(event.date);
        const formattedDate = eventDate.toISOString().split('T')[0];
        this.eventDateInput.value = formattedDate;
        
        if (event.time) {
            this.eventTimeInput.value = event.time;
        } else {
            this.eventTimeInput.value = '';
        }
        
        this.eventNotificationInput.checked = event.notification || false;
        
        this.modal.style.display = 'block';
    }
    
    closeModal() {
        this.modal.style.display = 'none';
        this.editingEventId = null;
    }
    
    saveEvent(e) {
        e.preventDefault();
        
        const title = this.eventTitleInput.value.trim();
        const description = this.eventDescriptionInput.value.trim();
        const date = this.eventDateInput.value;
        const time = this.eventTimeInput.value;
        const notification = this.eventNotificationInput.checked;
        
        if (!title || !date) {
            alert('Please fill in all required fields.');
            return;
        }
        
        const eventData = {
            title,
            description,
            date,
            time,
            notification,
            id: this.editingEventId || this.generateId()
        };
        
        if (this.editingEventId) {
            const index = this.events.findIndex(e => e.id === this.editingEventId);
            if (index !== -1) {
                this.events[index] = eventData;
            }
        } else {
            this.events.push(eventData);
        }
        
        this.saveEvents();
        
        if (notification && Notification.permission === 'granted') {
            this.scheduleNotification(eventData);
        }
        
        this.renderCalendar();
        this.renderEvents();
        this.closeModal();
    }
    
    deleteEvent(eventId) {
        if (confirm('Are you sure you want to delete this event?')) {
            this.events = this.events.filter(event => event.id !== eventId);
            this.saveEvents();
            this.renderCalendar();
            this.renderEvents();
        }
    }
    
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
    
    saveEvents() {
        localStorage.setItem('events', JSON.stringify(this.events));
    }
    
    renderEvents(filteredEvents = null) {
        const eventsToShow = filteredEvents || this.events;
        
        if (eventsToShow.length === 0) {
            this.eventsListElement.innerHTML = `
                <div class="empty-events">
                    <p>No events scheduled</p>
                    <button id="add-first-event" class="btn-primary">Add Your First Event</button>
                </div>
            `;
            
            document.getElementById('add-first-event').addEventListener('click', () => {
                this.openAddEventModal();
            });
            
            return;
        }
        
        const sortedEvents = eventsToShow.sort((a, b) => new Date(a.date) - new Date(b.date));
        
        this.eventsListElement.innerHTML = sortedEvents.map(event => {
            const eventDate = new Date(event.date);
            const formattedDate = eventDate.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
            
            const timeDisplay = event.time ? ` at ${event.time}` : '';
            
            return `
                <div class="event-item">
                    <div class="event-title">${event.title}</div>
                    <div class="event-date">${formattedDate}${timeDisplay}</div>
                    ${event.description ? `<div class="event-description">${event.description}</div>` : ''}
                    <div class="event-actions">
                        <button class="edit-btn btn-primary" data-id="${event.id}">Edit</button>
                        <button class="delete-btn btn-secondary" data-id="${event.id}">Delete</button>
                    </div>
                </div>
            `;
        }).join('');
        
        this.eventsListElement.querySelectorAll('.edit-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const eventId = e.target.getAttribute('data-id');
                this.openEditEventModal(eventId);
            });
        });
        
        this.eventsListElement.querySelectorAll('.delete-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                const eventId = e.target.getAttribute('data-id');
                this.deleteEvent(eventId);
            });
        });
    }
    
    checkNotificationPermission() {
        if (Notification.permission === 'default') {
            this.notificationPermission.style.display = 'block';
        }
    }
    
    requestNotificationPermission() {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                this.hideNotificationPermission();
                
                this.events.forEach(event => {
                    if (event.notification) {
                        this.scheduleNotification(event);
                    }
                });
            }
        });
    }
    
    hideNotificationPermission() {
        this.notificationPermission.style.display = 'none';
    }
    
    scheduleNotification(event) {
        const eventDate = new Date(event.date);
        
        if (event.time) {
            const [hours, minutes] = event.time.split(':');
            eventDate.setHours(parseInt(hours), parseInt(minutes));
        } else {
            eventDate.setHours(9, 0);
        }
        
        const now = new Date();
        const timeUntilEvent = eventDate.getTime() - now.getTime();
        
        if (timeUntilEvent > 0) {
            const notificationTime = timeUntilEvent - (60 * 60 * 1000);
            
            if (notificationTime > 0) {
                setTimeout(() => {
                    this.showNotification(event);
                }, notificationTime);
            }
        }
    }
    
    showNotification(event) {
        if (Notification.permission === 'granted') {
            const options = {
                body: event.description || 'Event reminder',
                icon: '/favicon.ico',
                badge: '/favicon.ico'
            };
            
            new Notification(`Reminder: ${event.title}`, options);
        }
    }
    
    checkEventNotifications() {
        this.events.forEach(event => {
            if (event.notification && Notification.permission === 'granted') {
                this.scheduleNotification(event);
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new EventCalendar();
});