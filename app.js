const DEFAULT_DATA = {
  income: 0,
  categories: {
    essenciais: {
      name: '🏠 Gastos Essenciais (Fixos)',
      examples: 'Aluguel, condomínio, água, luz, gás, internet, supermercado, transporte',
      items: [
        { name: 'Aluguel', value: 1200 },
        { name: 'Condomínio', value: 300 },
        { name: 'Água', value: 80 },
        { name: 'Luz', value: 150 },
        { name: 'Internet', value: 100 },
        { name: 'Supermercado', value: 600 },
        { name: 'Transporte', value: 300 }
      ]
    },
    variaveis: {
      name: '🎯 Gastos Variáveis',
      examples: 'Plano de saúde, consultas médicas, remédios, restaurantes, roupas',
      items: [
        { name: 'Plano de Saúde', value: 400 },
        { name: 'Consultas Médicas', value: 0 },
        { name: 'Remédios', value: 0 },
        { name: 'Restaurantes', value: 300 },
        { name: 'Roupas e Calçados', value: 0 }
      ]
    },
    superfluos: {
      name: '🌟 Gastos Supérfluos (Desejos)',
      examples: 'Streaming, cinema, viagens, compras por impulso',
      items: [
        { name: 'Streaming', value: 50 },
        { name: 'Cinema', value: 0 },
        { name: 'Viagens', value: 0 },
        { name: 'Compras por Impulso', value: 0 }
      ]
    },
    financeiros: {
      name: '💰 Gastos Financeiros',
      examples: 'Investimentos, poupança, cartão de crédito, seguros',
      items: [
        { name: 'Investimentos', value: 500 },
        { name: 'Poupança', value: 300 },
        { name: 'Cartão de Crédito', value: 0 },
        { name: 'Seguros', value: 0 }
      ]
    }
  }
};

class ExpenseTracker {
  constructor() {
    this.currentYear = new Date().getFullYear();
    this.currentMonth = new Date().getMonth() + 1;
    this.allData = this.loadAllData();
    this.data = this.getCurrentPeriodData();
    this.deferredPrompt = null;
    this.init();
  }

  init() {
    this.setupPeriodSelectors();
    this.renderCategories();
    this.setupEventListeners();
    this.updateSummary();
    this.setupDarkMode();
    this.setupPWA();
  }

  setupPeriodSelectors() {
    const yearInput = document.getElementById('year');
    const monthSelect = document.getElementById('month');
    
    yearInput.value = this.currentYear;
    monthSelect.value = this.currentMonth;

    yearInput.addEventListener('change', () => {
      this.currentYear = parseInt(yearInput.value);
      this.data = this.getCurrentPeriodData();
      this.renderCategories();
      this.updateSummary();
    });

    monthSelect.addEventListener('change', () => {
      this.currentMonth = parseInt(monthSelect.value);
      this.data = this.getCurrentPeriodData();
      this.renderCategories();
      this.updateSummary();
    });
  }

  getPeriodKey() {
    return `${this.currentYear}-${this.currentMonth}`;
  }

  loadAllData() {
    const saved = localStorage.getItem('expenseDataAll');
    return saved ? JSON.parse(saved) : {};
  }

  getCurrentPeriodData() {
    const key = this.getPeriodKey();
    if (!this.allData[key]) {
      this.allData[key] = JSON.parse(JSON.stringify(DEFAULT_DATA));
    }
    return this.allData[key];
  }

  saveData() {
    const key = this.getPeriodKey();
    this.allData[key] = this.data;
    localStorage.setItem('expenseDataAll', JSON.stringify(this.allData));
    this.updateSummary();
  }

  setupDarkMode() {
    const darkModeBtn = document.getElementById('dark-mode-toggle');
    const isDark = localStorage.getItem('darkMode') === 'true';
    
    if (isDark) {
      document.body.classList.add('dark-mode');
      darkModeBtn.textContent = '☀️';
    }

    darkModeBtn.addEventListener('click', () => {
      document.body.classList.toggle('dark-mode');
      const isDarkNow = document.body.classList.contains('dark-mode');
      localStorage.setItem('darkMode', isDarkNow);
      darkModeBtn.textContent = isDarkNow ? '☀️' : '🌙';
    });
  }

  setupPWA() {
    // Register service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .catch(err => console.log('Service worker registration failed:', err));
    }

    const installBtn = document.getElementById('install-btn');
    
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      installBtn.style.display = 'none';
      return;
    }

    // Listen for install prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      installBtn.style.display = 'block';
    });

    // Handle install button click
    installBtn.addEventListener('click', async () => {
      if (!this.deferredPrompt) return;
      
      this.deferredPrompt.prompt();
      const { outcome } = await this.deferredPrompt.userChoice;
      
      if (outcome === 'accepted') {
        installBtn.style.display = 'none';
      }
      
      this.deferredPrompt = null;
    });

    // Hide install button when app is installed
    window.addEventListener('appinstalled', () => {
      installBtn.style.display = 'none';
      this.deferredPrompt = null;
    });
  }

  renderCategories() {
    const container = document.getElementById('categories');
    container.innerHTML = '';

    Object.keys(this.data.categories).forEach(categoryId => {
      const category = this.data.categories[categoryId];
      const categoryEl = document.createElement('div');
      categoryEl.className = 'category';
      
      const total = this.getCategoryTotal(categoryId);
      
      const examplesText = category.examples ? `<div class="category-examples">${category.examples}</div>` : '';
      
      categoryEl.innerHTML = `
        <div class="category-header" data-category="${categoryId}">
          <h2>
            <div>${category.name}</div>
            ${examplesText}
          </h2>
          <div class="category-header-right">
            <span class="category-total">R$ ${this.formatMoney(total)}</span>
            <button class="delete-category-btn" data-category="${categoryId}" title="Remover categoria">×</button>
          </div>
        </div>
        <div class="category-content">
          <div class="items" data-category="${categoryId}">
            ${this.renderItems(categoryId)}
          </div>
          <div class="add-item-section">
            <input 
              type="text" 
              placeholder="Novo item" 
              class="new-item-name"
              data-category="${categoryId}"
            >
            <input 
              type="number" 
              placeholder="Valor" 
              class="new-item-value"
              data-category="${categoryId}"
              step="0.01"
              min="0"
            >
            <button class="add-btn" data-category="${categoryId}">Adicionar</button>
          </div>
        </div>
      `;
      
      container.appendChild(categoryEl);
    });

    // Add new category section
    const newCategorySection = document.createElement('div');
    newCategorySection.className = 'new-category-section';
    newCategorySection.innerHTML = `
      <input 
        type="text" 
        id="new-category-name" 
        placeholder="Nome da nova categoria"
      >
      <button id="add-category-btn" class="add-btn">Adicionar Categoria</button>
    `;
    container.appendChild(newCategorySection);

    document.getElementById('income').value = this.data.income || '';
  }

  renderItems(categoryId) {
    const category = this.data.categories[categoryId];
    return category.items.map((item, index) => `
      <div class="item">
        <span class="item-name">${item.name}</span>
        <input 
          type="number" 
          value="${item.value}" 
          step="0.01"
          min="0"
          data-category="${categoryId}"
          data-index="${index}"
          class="item-input"
        >
        <button class="delete-btn" data-category="${categoryId}" data-index="${index}">×</button>
      </div>
    `).join('');
  }

  setupEventListeners() {
    document.getElementById('income').addEventListener('input', (e) => {
      this.data.income = parseFloat(e.target.value) || 0;
      this.saveData();
    });

    document.getElementById('categories').addEventListener('click', (e) => {
      if (e.target.classList.contains('add-btn')) {
        const categoryId = e.target.dataset.category;
        if (categoryId) {
          const nameInput = document.querySelector(`.new-item-name[data-category="${categoryId}"]`);
          const valueInput = document.querySelector(`.new-item-value[data-category="${categoryId}"]`);
          const name = nameInput.value.trim();
          const value = parseFloat(valueInput.value) || 0;
          
          if (name) {
            this.data.categories[categoryId].items.push({ name, value });
            this.saveData();
            this.renderCategories();
          }
        }
      }

      if (e.target.id === 'add-category-btn') {
        const input = document.getElementById('new-category-name');
        const name = input.value.trim();
        
        if (name) {
          const categoryId = 'cat_' + Date.now();
          this.data.categories[categoryId] = {
            name: name,
            examples: '',
            items: []
          };
          this.saveData();
          this.renderCategories();
        }
      }

      if (e.target.classList.contains('delete-btn')) {
        const categoryId = e.target.dataset.category;
        const index = parseInt(e.target.dataset.index);
        this.data.categories[categoryId].items.splice(index, 1);
        this.saveData();
        this.renderCategories();
      }

      if (e.target.classList.contains('delete-category-btn')) {
        const categoryId = e.target.dataset.category;
        if (confirm(`Deseja realmente remover a categoria "${this.data.categories[categoryId].name}"?`)) {
          delete this.data.categories[categoryId];
          this.saveData();
          this.renderCategories();
        }
      }
    });

    document.getElementById('categories').addEventListener('input', (e) => {
      if (e.target.classList.contains('item-input')) {
        const categoryId = e.target.dataset.category;
        const index = parseInt(e.target.dataset.index);
        this.data.categories[categoryId].items[index].value = parseFloat(e.target.value) || 0;
        this.saveData();
      }
    });

    document.getElementById('clear-btn').addEventListener('click', () => {
      if (confirm('Deseja realmente limpar todos os dados?')) {
        this.data = {
          income: 0,
          categories: {
            essenciais: { name: '🏠 Gastos Essenciais (Fixos)', examples: 'Aluguel, condomínio, água, luz, gás, internet, supermercado, transporte', items: [] },
            variaveis: { name: '🎯 Gastos Variáveis', examples: 'Plano de saúde, consultas médicas, remédios, restaurantes, roupas', items: [] },
            superfluos: { name: '🌟 Gastos Supérfluos (Desejos)', examples: 'Streaming, cinema, viagens, compras por impulso', items: [] },
            financeiros: { name: '💰 Gastos Financeiros', examples: 'Investimentos, poupança, cartão de crédito, seguros', items: [] }
          }
        };
        this.saveData();
        this.renderCategories();
      }
    });

    document.getElementById('restore-btn').addEventListener('click', () => {
      if (confirm('Deseja restaurar os exemplos padrão?')) {
        this.data = JSON.parse(JSON.stringify(DEFAULT_DATA));
        this.saveData();
        this.renderCategories();
      }
    });

    document.getElementById('examples-btn').addEventListener('click', () => {
      document.getElementById('examples-modal').classList.add('active');
    });

    document.querySelectorAll('.modal-close').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const modalId = e.target.dataset.modal;
        document.getElementById(modalId).classList.remove('active');
      });
    });

    document.querySelectorAll('.modal').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
          e.target.classList.remove('active');
        }
      });
    });

    document.getElementById('compare-btn').addEventListener('click', () => {
      this.openCompareModal();
    });
  }

  getCategoryTotal(categoryId) {
    return this.data.categories[categoryId].items.reduce((sum, item) => sum + item.value, 0);
  }

  getTotalExpenses() {
    return Object.keys(this.data.categories).reduce((sum, catId) => {
      return sum + this.getCategoryTotal(catId);
    }, 0);
  }

  updateSummary() {
    const total = this.getTotalExpenses();
    const balance = this.data.income - total;
    const commitment = this.data.income > 0 ? (total / this.data.income * 100) : 0;

    document.getElementById('total-expenses').textContent = `R$ ${this.formatMoney(total)}`;
    document.getElementById('balance').textContent = `R$ ${this.formatMoney(balance)}`;
    document.getElementById('balance').style.color = balance >= 0 ? '#1a1a1a' : '#d32f2f';
    document.getElementById('commitment').textContent = `${commitment.toFixed(1)}%`;
    document.getElementById('commitment').style.color = commitment > 100 ? '#d32f2f' : '#1a1a1a';
    
    // Update category totals without re-rendering
    Object.keys(this.data.categories).forEach(categoryId => {
      const total = this.getCategoryTotal(categoryId);
      const totalEl = document.querySelector(`.category-header[data-category="${categoryId}"] .category-total`);
      if (totalEl) {
        totalEl.textContent = `R$ ${this.formatMoney(total)}`;
      }
    });
  }

  formatMoney(value) {
    return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  openCompareModal() {
    const modal = document.getElementById('compare-modal');
    const month1 = document.getElementById('compare-month1');
    const month2 = document.getElementById('compare-month2');
    const year1 = document.getElementById('compare-year1');
    const year2 = document.getElementById('compare-year2');

    const monthOptions = `
      <option value="1">Janeiro</option>
      <option value="2">Fevereiro</option>
      <option value="3">Março</option>
      <option value="4">Abril</option>
      <option value="5">Maio</option>
      <option value="6">Junho</option>
      <option value="7">Julho</option>
      <option value="8">Agosto</option>
      <option value="9">Setembro</option>
      <option value="10">Outubro</option>
      <option value="11">Novembro</option>
      <option value="12">Dezembro</option>
    `;

    month1.innerHTML = monthOptions;
    month2.innerHTML = monthOptions;
    
    month1.value = this.currentMonth;
    year1.value = this.currentYear;
    
    const prevMonth = this.currentMonth === 1 ? 12 : this.currentMonth - 1;
    const prevYear = this.currentMonth === 1 ? this.currentYear - 1 : this.currentYear;
    month2.value = prevMonth;
    year2.value = prevYear;

    const updateComparison = () => {
      const key1 = `${year1.value}-${month1.value}`;
      const key2 = `${year2.value}-${month2.value}`;
      const data1 = this.allData[key1] || JSON.parse(JSON.stringify(DEFAULT_DATA));
      const data2 = this.allData[key2] || JSON.parse(JSON.stringify(DEFAULT_DATA));

      const total1 = this.calculateTotal(data1);
      const total2 = this.calculateTotal(data2);
      const diff = total1 - total2;
      const diffPercent = total2 > 0 ? ((diff / total2) * 100) : 0;

      const monthNames = ['', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 
                         'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

      const resultDiv = document.getElementById('comparison-result');
      resultDiv.innerHTML = `
        <h3>Comparação: ${monthNames[month1.value]}/${year1.value} vs ${monthNames[month2.value]}/${year2.value}</h3>
        <table class="comparison-table">
          <thead>
            <tr>
              <th>Métrica</th>
              <th>${monthNames[month1.value]}/${year1.value}</th>
              <th>${monthNames[month2.value]}/${year2.value}</th>
              <th>Diferença</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Renda</td>
              <td>R$ ${this.formatMoney(data1.income)}</td>
              <td>R$ ${this.formatMoney(data2.income)}</td>
              <td class="${data1.income - data2.income >= 0 ? 'diff-positive' : 'diff-negative'}">
                ${data1.income - data2.income >= 0 ? '+' : ''}R$ ${this.formatMoney(data1.income - data2.income)}
              </td>
            </tr>
            <tr>
              <td>Total de Gastos</td>
              <td>R$ ${this.formatMoney(total1)}</td>
              <td>R$ ${this.formatMoney(total2)}</td>
              <td class="${diff <= 0 ? 'diff-positive' : 'diff-negative'}">
                ${diff >= 0 ? '+' : ''}R$ ${this.formatMoney(diff)} (${diffPercent >= 0 ? '+' : ''}${diffPercent.toFixed(1)}%)
              </td>
            </tr>
            <tr>
              <td>Saldo</td>
              <td>R$ ${this.formatMoney(data1.income - total1)}</td>
              <td>R$ ${this.formatMoney(data2.income - total2)}</td>
              <td class="${(data1.income - total1) - (data2.income - total2) >= 0 ? 'diff-positive' : 'diff-negative'}">
                ${(data1.income - total1) - (data2.income - total2) >= 0 ? '+' : ''}R$ ${this.formatMoney((data1.income - total1) - (data2.income - total2))}
              </td>
            </tr>
          </tbody>
        </table>
      `;
    };

    month1.addEventListener('change', updateComparison);
    month2.addEventListener('change', updateComparison);
    year1.addEventListener('input', updateComparison);
    year2.addEventListener('input', updateComparison);

    updateComparison();
    modal.classList.add('active');
  }

  calculateTotal(data) {
    return Object.keys(data.categories).reduce((sum, catId) => {
      return sum + data.categories[catId].items.reduce((s, item) => s + item.value, 0);
    }, 0);
  }
}

new ExpenseTracker();