interface Address {
    city: string;
    street: string;
    house: string;
}

interface Organization {
    id: number;
    name: string;
    director: string;
    phone: string;
    address: Address;
}

type SortField = 'name' | 'director';
type SortDirection = 'asc' | 'desc';

class OrganizationStore {
    private organizations: Organization[] = [];
    private searchQuery = '';
    private currentPage = 1;
    private sortField: SortField = 'name';
    private sortDirection: SortDirection = 'asc';
    private itemsPerPage = 5;
    private editingOrg: Organization | null = null;

    get filteredOrgs(): Organization[] {
        let result = [...this.organizations];

        if (this.searchQuery) {
            result = result.filter(org =>
                org.director.toLowerCase().includes(this.searchQuery.toLowerCase())
            );
        }

        result.sort((a, b) => {
            const fieldA = a[this.sortField].toLowerCase();
            const fieldB = b[this.sortField].toLowerCase();
            
            return this.sortDirection === 'asc' 
                ? fieldA.localeCompare(fieldB)
                : fieldB.localeCompare(fieldA);
        });

        return result;
    }

    get totalPages(): number {
        return Math.ceil(this.filteredOrgs.length / this.itemsPerPage) || 1;
    }

    get paginatedOrgs(): Organization[] {
        const start = (this.currentPage - 1) * this.itemsPerPage;
        return this.filteredOrgs.slice(start, start + this.itemsPerPage);
    }

    sortBy(field: SortField): void {
        if (this.sortField === field) {
            this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
            this.sortField = field;
            this.sortDirection = 'asc';
        }
        this.updateSortIcons();
        this.render();
    }

    addOrg(orgData: Omit<Organization, 'id'>): void {
        const org: Organization = { id: Date.now(), ...orgData };
        this.organizations.push(org);
        this.saveToStorage();
        this.render();
    }

    updateOrg(id: number, orgData: Omit<Organization, 'id'>): void {
        const index = this.organizations.findIndex(org => org.id === id);
        if (index !== -1) {
            this.organizations[index] = { ...orgData, id };
            this.saveToStorage();
            this.render();
        }
    }

    deleteOrg(id: number): void {
        this.organizations = this.organizations.filter(org => org.id !== id);
        this.saveToStorage();
        
        if (this.currentPage > this.totalPages && this.totalPages > 0) {
            this.currentPage = this.totalPages;
        }
        
        this.render();
    }

    private saveToStorage(): void {
        localStorage.setItem('organizations', JSON.stringify(this.organizations));
    }

    loadFromStorage(): void {
        const saved = localStorage.getItem('organizations');
        if (saved) {
            this.organizations = JSON.parse(saved);
        } else {
            this.organizations = [
                {
                    id: 1,
                    name: 'ООО "Вектор"',
                    director: 'Иванов И.И.',
                    phone: '+7 (000) 123-45-67',
                    address: { city: 'Москва', street: 'Ленина', house: '1' }
                },
                {
                    id: 2,
                    name: 'ИП Сидоров С.С.',
                    director: 'Сидоров С.С.',
                    phone: '+7 (000) 567-89-99',
                    address: { city: 'СПб', street: 'Невский', house: '2' }
                }
            ];
            this.saveToStorage();
        }
    }

    private formatAddress(address: Address): string {
        return `г. ${address.city}, ул. ${address.street}, д. ${address.house}`;
    }

    formatPhone(value: string): string {
        const digits = value.replace(/\D/g, '').slice(0, 11);
        
        if (digits.length === 0) return '';
        if (digits.length <= 1) return `+7 (${digits}`;
        if (digits.length <= 4) return `+7 (${digits.slice(1)}`;
        if (digits.length <= 7) return `+7 (${digits.slice(1, 4)}) ${digits.slice(4)}`;
        if (digits.length <= 9) return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
        
        return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
    }

    private validatePhone(value: string): boolean {
        const digits = value.replace(/\D/g, '');
        return digits.length === 11 && digits.startsWith('7');
    }

    private updateSortIcons(): void {
        document.querySelectorAll('.sort-icon').forEach(icon => {
            (icon as HTMLElement).textContent = '↕';
        });
        
        const activeHeader = document.querySelector(`[data-sort="${this.sortField}"] .sort-icon`) as HTMLElement;
        if (activeHeader) {
            activeHeader.textContent = this.sortDirection === 'asc' ? '↑' : '↓';
        }
    }

    render(): void {
        this.renderTable();
        this.renderPagination();
    }

    private renderTable(): void {
        const tbody = document.getElementById('tableBody') as HTMLTableSectionElement;
        tbody.innerHTML = '';

        this.paginatedOrgs.forEach(org => {
            const row = document.createElement('tr');
            row.className = 'table-row';
            row.onclick = () => this.editOrg(org);
            
            row.innerHTML = `
                <td>${org.name}</td>
                <td>${org.director}</td>
                <td>${org.phone}</td>
                <td>${this.formatAddress(org.address)}</td>
                <td class="delete-cell">
                    <button class="btn btn--danger" onclick="event.stopPropagation(); window.store.deleteOrg(${org.id})">X</button>
                </td>
            `;
            
            tbody.appendChild(row);
        });
    }

    private renderPagination(): void {
        const pageInfo = document.getElementById('pageInfo') as HTMLElement;
        const prevBtn = document.getElementById('prevBtn') as HTMLButtonElement;
        const nextBtn = document.getElementById('nextBtn') as HTMLButtonElement;

        pageInfo.textContent = `Страница ${this.currentPage} из ${this.totalPages}`;
        prevBtn.disabled = this.currentPage === 1;
        nextBtn.disabled = this.currentPage === this.totalPages;
    }

    editOrg(org: Organization): void {
        this.editingOrg = { ...org };
        this.showModal('Редактировать организацию');
        this.fillForm(org);
    }

    showModal(title: string): void {
        (document.getElementById('modalTitle') as HTMLElement).textContent = title;
        (document.getElementById('modal') as HTMLElement).style.display = 'flex';
    }

    hideModal(): void {
        (document.getElementById('modal') as HTMLElement).style.display = 'none';
        this.clearForm();
        this.editingOrg = null;
    }

    private fillForm(org: Organization): void {
        (document.getElementById('nameInput') as HTMLInputElement).value = org.name;
        (document.getElementById('directorInput') as HTMLInputElement).value = org.director;
        (document.getElementById('phoneInput') as HTMLInputElement).value = org.phone;
        (document.getElementById('cityInput') as HTMLInputElement).value = org.address.city;
        (document.getElementById('streetInput') as HTMLInputElement).value = org.address.street;
        (document.getElementById('houseInput') as HTMLInputElement).value = org.address.house;
    }

    private clearForm(): void {
        ['nameInput', 'directorInput', 'phoneInput', 'cityInput', 'streetInput', 'houseInput']
            .forEach(id => (document.getElementById(id) as HTMLInputElement).value = '');
    }

    private getFormData(): Omit<Organization, 'id'> {
        return {
            name: (document.getElementById('nameInput') as HTMLInputElement).value.trim(),
            director: (document.getElementById('directorInput') as HTMLInputElement).value.trim(),
            phone: (document.getElementById('phoneInput') as HTMLInputElement).value.trim(),
            address: {
                city: (document.getElementById('cityInput') as HTMLInputElement).value.trim(),
                street: (document.getElementById('streetInput') as HTMLInputElement).value.trim(),
                house: (document.getElementById('houseInput') as HTMLInputElement).value.trim()
            }
        };
    }

    private isFormValid(): boolean {
        const data = this.getFormData();
        return !!(data.name && data.director && this.validatePhone(data.phone) && 
                 data.address.city && data.address.street && data.address.house);
    }

    saveForm(): void {
        if (!this.isFormValid()) return;
        
        const formData = this.getFormData();
        
        if (this.editingOrg) {
            this.updateOrg(this.editingOrg.id, formData);
        } else {
            this.addOrg(formData);
        }
        
        this.hideModal();
    }

    nextPage(): void {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            this.render();
        }
    }

    prevPage(): void {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.render();
        }
    }

    setSearchQuery(query: string): void {
        this.searchQuery = query;
        this.currentPage = 1;
        this.render();
    }
}

const store = new OrganizationStore();
(window as any).store = store;

document.addEventListener('DOMContentLoaded', () => {
    store.loadFromStorage();
    store.render();
    
    document.getElementById('searchInput')!.addEventListener('input', (e) => {
        store.setSearchQuery((e.target as HTMLInputElement).value);
    });

    document.getElementById('phoneInput')!.addEventListener('input', (e) => {
        const input = e.target as HTMLInputElement;
        input.value = store.formatPhone(input.value);
    });

    document.getElementById('addBtn')!.addEventListener('click', () => {
        store.showModal('Добавить организацию');
    });

    document.getElementById('saveBtn')!.addEventListener('click', () => {
        store.saveForm();
    });

    document.getElementById('cancelBtn')!.addEventListener('click', () => {
        store.hideModal();
    });

    document.getElementById('prevBtn')!.addEventListener('click', () => {
        store.prevPage();
    });

    document.getElementById('nextBtn')!.addEventListener('click', () => {
        store.nextPage();
    });

    document.querySelectorAll('[data-sort]').forEach(header => {
        header.addEventListener('click', () => {
            const field = header.getAttribute('data-sort') as SortField;
            store.sortBy(field);
        });
    });

    document.getElementById('modal')!.addEventListener('click', (e) => {
        if (e.target === document.getElementById('modal')) {
            store.hideModal();
        }
    });
});