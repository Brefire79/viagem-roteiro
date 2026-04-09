import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTrip } from '../contexts/TripContext';
import { 
  Plus, Plane, Car, Hotel, MapPin, UtensilsCrossed, MoreHorizontal,
  DollarSign, TrendingUp, X, Edit2, Trash2, Receipt, Download, Calendar
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { pageVariants, cardVariants, buttonVariants, modalOverlayVariants, modalContentVariants } from '../utils/motionVariants';
import { pdfExporter } from '../utils/pdfExporter';

const FinanceiroPage = () => {
  const { expenses, addExpense, updateExpense, deleteExpense, currentTrip, participants } = useTrip();
  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [toast, setToast] = useState(null);
  const [formData, setFormData] = useState({
    category: 'aereo',
    description: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    status: 'pago' // 'pago' ou 'pendente'
  });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Categorias de despesas
  const categories = {
    aereo: { icon: Plane, label: 'Aéreo', color: 'bg-ocean' },
    transfer: { icon: Car, label: 'Transfer', color: 'bg-aqua' },
    hospedagem: { icon: Hotel, label: 'Hospedagem', color: 'bg-purple-500' },
    passeios: { icon: MapPin, label: 'Passeios', color: 'bg-green-500' },
    alimentacao: { icon: UtensilsCrossed, label: 'Alimentação', color: 'bg-orange-500' },
    outros: { icon: MoreHorizontal, label: 'Outros', color: 'bg-gray-500' }
  };

  // Função para exportar PDF
  const handleExportPDF = async () => {
    if (!currentTrip || !expenses.length) {
      showToast('Nenhuma despesa encontrada para exportar', 'error');
      return;
    }

    const sortedExpenses = sortExpensesByDate(expenses);
    
    // Preparar dados para exportação
    const exportData = {
      trip: {
        name: currentTrip.name,
        destination: currentTrip.destination,
        startDate: currentTrip.startDate,
        endDate: currentTrip.endDate
      },
      expenses: sortedExpenses.map(expense => ({
        ...expense,
        paidByName: getParticipantName(expense.paidBy)
      })),
      summary: {
        total: calculations.total,
        count: sortedExpenses.length,
        average: calculations.total / sortedExpenses.length,
        totalPending: calculations.totalPending
      }
    };

    const filename = `financeiro-${currentTrip.name.toLowerCase().replace(/\s+/g, '-')}-${format(new Date(), 'yyyy-MM-dd')}`;
    
    const success = await pdfExporter.exportFinanceReport(exportData, filename);
    
    if (success) {
      showToast('PDF exportado com sucesso!');
    } else {
      showToast('Erro ao exportar PDF. Tente novamente.', 'error');
    }
  };

  // Função auxiliar para pegar nome do participante
  const getParticipantName = (participantId) => {
    return participants.find(p => p.id === participantId)?.name || 'Desconhecido';
  };

  // Função para ordenar despesas por data (crescente - mais antiga primeiro)
  const sortExpensesByDate = (expensesToSort) => {
    return [...expensesToSort].sort((a, b) => {
      // Converter Firestore Timestamp ou Date para Date JavaScript
      let dateA, dateB;
      
      if (a.date?.toDate) {
        dateA = a.date.toDate();
      } else if (a.date instanceof Date) {
        dateA = a.date;
      } else {
        dateA = new Date(a.date);
      }
      
      if (b.date?.toDate) {
        dateB = b.date.toDate();
      } else if (b.date instanceof Date) {
        dateB = b.date;
      } else {
        dateB = new Date(b.date);
      }
      
      // Converter para UTC para comparação consistente
      const timeA = dateA.getTime();
      const timeB = dateB.getTime();
      
      return timeA - timeB;
    });
  };

  // Cálculos financeiros
  const calculations = useMemo(() => {
    // Filtrar despesas: se não tem status, considera como pago (compatibilidade com dados antigos)
    const paidExpenses = expenses.filter(exp => !exp.status || exp.status === 'pago');
    const pendingExpenses = expenses.filter(exp => exp.status === 'pendente');
    
    // Total geral (despesas pagas)
    const total = paidExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
    const totalPending = pendingExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0);

    // Total por categoria (despesas pagas)
    const byCategory = paidExpenses.reduce((acc, exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + Number(exp.amount);
      return acc;
    }, {});

    return {
      total,
      totalPending,
      byCategory
    };
  }, [expenses]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validação
    if (!formData.date) {
      showToast('Por favor, selecione uma data para a despesa', 'error');
      return;
    }

    if (!formData.amount || Number(formData.amount) <= 0) {
      showToast('Digite um valor válido para a despesa', 'error');
      return;
    }

    // Cria data em UTC para evitar problemas de timezone
    const [year, month, day] = formData.date.split('-').map(Number);
    
    // Validação de valores numéricos
    if (isNaN(year) || isNaN(month) || isNaN(day)) {
      showToast('Data inválida. Verifique os valores inseridos.', 'error');
      return;
    }
    
    // Criar Date em UTC (meio-dia) para evitar problemas de fuso horário
    const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0));
    
    const expenseData = {
      ...formData,
      amount: Number(formData.amount),
      date: utcDate,
      status: formData.status || 'pago'
    };

    let result;
    if (editingExpense) {
      result = await updateExpense(editingExpense.id, expenseData);
    } else {
      result = await addExpense(expenseData);
    }

    if (result.success) {
      handleCloseModal();
      showToast(editingExpense ? 'Despesa atualizada!' : 'Despesa adicionada!');
    } else {
      showToast('Erro ao salvar despesa: ' + (result.error || 'Erro desconhecido'), 'error');
    }
  };

  const handleOpenModal = (expense = null) => {
    if (expense) {
      // Converte data usando UTC
      let expenseDate;
      if (expense.date?.toDate) {
        expenseDate = expense.date.toDate();
      } else if (expense.date instanceof Date) {
        expenseDate = expense.date;
      } else {
        expenseDate = new Date(expense.date);
      }
      
      // Extrair componentes em UTC
      const year = expenseDate.getUTCFullYear();
      const month = expenseDate.getUTCMonth() + 1;
      const day = expenseDate.getUTCDate();
      
      setEditingExpense(expense);
      setFormData({
        category: expense.category,
        description: expense.description,
        amount: expense.amount.toString(),
        date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        status: expense.status || 'pago'
      });
    } else {
      setEditingExpense(null);
      setFormData({
        category: 'aereo',
        description: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        status: 'pago'
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingExpense(null);
  };

  const handleDeleteExpense = async (expenseId) => {
    await deleteExpense(expenseId);
    showToast('Despesa excluída.');
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  if (!currentTrip) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="card text-center py-12">
          <DollarSign className="w-16 h-16 text-sand-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-dark mb-2">Nenhuma viagem encontrada</h2>
          <p className="text-sand-500">Crie uma viagem para começar</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div 
      className="max-w-6xl mx-auto"
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {/* Header */}
      <div className="mb-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <motion.h1 
              className="text-3xl font-bold text-dark mb-2"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              💰 Financeiro
            </motion.h1>
            <motion.p 
              className="text-sand-500"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              Veja quanto gastou, quanto deve e quanto tem a receber
            </motion.p>
            {(currentTrip.startDate || currentTrip.endDate) && (
              <motion.p
                className="text-xs text-sand-400 mt-1 flex items-center gap-1"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.15 }}
              >
                <Calendar className="w-3 h-3" />
                {currentTrip.startDate && currentTrip.endDate
                  ? `${new Date(currentTrip.startDate + 'T12:00:00').toLocaleDateString('pt-BR')} — ${new Date(currentTrip.endDate + 'T12:00:00').toLocaleDateString('pt-BR')}`
                  : currentTrip.startDate
                  ? `A partir de ${new Date(currentTrip.startDate + 'T12:00:00').toLocaleDateString('pt-BR')}`
                  : `Até ${new Date(currentTrip.endDate + 'T12:00:00').toLocaleDateString('pt-BR')}`
                }
              </motion.p>
            )}
          </div>
          
          {/* Botão Exportar PDF */}
          {expenses.length > 0 && (
            <motion.button
              variants={buttonVariants}
              whileHover="hover"
              whileTap="tap"
              onClick={handleExportPDF}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl font-semibold flex items-center gap-2 transition-colors"
            >
              <Download className="h-4 w-4" />
              Exportar PDF
            </motion.button>
          )}
        </div>
      </div>

      {/* 1️⃣ TOPO – RESUMO ABSOLUTO */}
      <motion.div 
        className="card bg-gradient-to-br from-ocean to-ocean-700 text-white mb-6 p-6 md:p-8"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className="text-center mb-4 md:mb-6">
          <p className="text-xs md:text-sm opacity-80 uppercase tracking-wider mb-2">{currentTrip.name}</p>
          <motion.p 
            className="text-4xl md:text-5xl lg:text-6xl font-black"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          >
            {formatCurrency(calculations.total)}
          </motion.p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:gap-4 mb-4 md:mb-6">
          {Object.entries(categories).map(([key, { icon: Icon, label }], index) => {
            const amount = calculations.byCategory[key] || 0;
            if (amount === 0) return null;
            const percentage = calculations.total > 0 ? (amount / calculations.total) * 100 : 0;

            return (
              <motion.div 
                key={key} 
                className="bg-white bg-opacity-20 backdrop-blur-sm rounded-lg p-3"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + (index * 0.05) }}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Icon className="w-4 h-4" />
                  <span className="text-xs font-medium truncate">{label}</span>
                </div>
                <p className="text-base md:text-lg font-bold truncate">{formatCurrency(amount)}</p>
                <p className="text-xs opacity-75">{percentage.toFixed(0)}%</p>
              </motion.div>
            );
          })}
        </div>

        <div className="flex justify-center gap-6 md:gap-8 text-center pt-4 border-t border-white border-opacity-30">
          <div>
            <p className="text-xs opacity-80 mb-1">Despesas Pagas</p>
            <p className="text-xl md:text-2xl font-bold">{expenses.filter(e => !e.status || e.status === 'pago').length}</p>
          </div>
          {calculations.totalPending > 0 && (
            <div>
              <p className="text-xs opacity-80 mb-1">Pendentes</p>
              <p className="text-xl md:text-2xl font-bold text-orange-200">{expenses.filter(e => e.status === 'pendente').length}</p>
            </div>
          )}
          <div>
            <p className="text-xs opacity-80 mb-1">Participantes</p>
            <p className="text-xl md:text-2xl font-bold">{participants.length}</p>
          </div>
        </div>
        
        {/* Aviso de despesas pendentes */}
        {calculations.totalPending > 0 && (
          <motion.div
            className="mt-4 bg-orange-500 bg-opacity-90 backdrop-blur-sm rounded-lg p-3 text-center"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            <p className="text-sm font-semibold">
              ⚠️ {formatCurrency(calculations.totalPending)} em despesas pendentes
            </p>
          </motion.div>
        )}
      </motion.div>

      {/* Botão adicionar despesa */}
      <motion.button
        onClick={() => handleOpenModal()}
        className="btn-primary w-full sm:w-auto mb-6 shadow-lg"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.98 }}
      >
        <Plus className="w-5 h-5 inline mr-2" />
        Adicionar Despesa
      </motion.button>

      {/* Lista de despesas */}
      {expenses.length === 0 ? (
        <motion.div 
          className="card text-center py-12"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
        >
          <Receipt className="w-16 h-16 text-sand-400 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-dark mb-2">Nenhuma despesa ainda</h3>
          <p className="text-sand-500">Adicione a primeira despesa da viagem</p>
        </motion.div>
      ) : (
        <motion.div 
          className="card"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
        >
          <h2 className="text-xl font-bold text-dark mb-4 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-ocean" />
            Todas as Despesas ({expenses.length})
          </h2>
          <div className="space-y-6">
          {(() => {
            // Agrupar despesas por data
            const sortedExpenses = sortExpensesByDate(expenses);
            const groupedByDate = {};
            
            sortedExpenses.forEach(expense => {
              let expenseDate;
              if (expense.date?.toDate) {
                expenseDate = expense.date.toDate();
              } else if (expense.date instanceof Date) {
                expenseDate = expense.date;
              } else {
                expenseDate = new Date(expense.date);
              }
              
              const day = expenseDate.getUTCDate();
              const month = expenseDate.getUTCMonth();
              const year = expenseDate.getUTCFullYear();
              const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              
              if (!groupedByDate[dateKey]) {
                groupedByDate[dateKey] = [];
              }
              groupedByDate[dateKey].push(expense);
            });
            
            // Renderizar grupos por data
            return Object.keys(groupedByDate).map((dateKey, dateIdx) => {
              const expensesOnDate = groupedByDate[dateKey];
              const [year, month, day] = dateKey.split('-').map(Number);
              const displayDate = new Date(year, month - 1, day);
              const totalOnDate = expensesOnDate.reduce((sum, exp) => sum + Number(exp.amount), 0);
              
              return (
                <div key={dateKey} className="space-y-3">
                  {/* Header da data */}
                  <div className="flex items-center justify-between px-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-ocean-100 to-aqua-100 rounded-lg flex items-center justify-center">
                        <span className="text-sm font-bold text-ocean">{day}</span>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-dark">
                          {format(displayDate, "EEEE, d 'de' MMMM", { locale: ptBR })}
                        </p>
                        <p className="text-xs text-sand-500">
                          {expensesOnDate.length} {expensesOnDate.length === 1 ? 'despesa' : 'despesas'}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-ocean">
                      {formatCurrency(totalOnDate)}
                    </p>
                  </div>
                  
                  {/* Despesas do dia */}
                  <div className="space-y-2 pl-4">
          {expensesOnDate.map((expense, index) => {
            const CategoryIcon = categories[expense.category].icon;
            const categoryColor = categories[expense.category].color;
            let expenseDate;
            if (expense.date?.toDate) {
              expenseDate = expense.date.toDate();
            } else if (expense.date instanceof Date) {
              expenseDate = expense.date;
            } else {
              expenseDate = new Date(expense.date);
            }
            
            // Extrair data em UTC para exibição correta
            const day = expenseDate.getUTCDate();
            const month = expenseDate.getUTCMonth();
            const year = expenseDate.getUTCFullYear();
            const displayDate = new Date(year, month, day);
            
            // Considera despesas sem status como pagas (compatibilidade)
            const isPendente = expense.status === 'pendente';
            const isPago = expense.status === 'pago';

            return (
              <motion.div 
                key={expense.id} 
                className={`p-4 rounded-xl transition-all relative ${
                  isPendente
                    ? 'bg-orange-50 hover:bg-orange-100 border-2 border-orange-200'
                    : 'bg-sand-50 hover:bg-sand-100'
                }`}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: dateIdx * 0.05 + (index * 0.03) }}
                whileHover={{ x: 4 }}
              >
                {/* Badge de status pendente */}
                {isPendente && (
                  <div className="absolute -top-2 -right-2 bg-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-md flex items-center gap-1">
                    <span>⏳</span>
                    PENDENTE
                  </div>
                )}
                
                <div className="flex gap-4">
                  {/* Ícone */}
                  <div className={`${categoryColor} w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${isPendente && 'opacity-60'}`}>
                    <CategoryIcon className="w-6 h-6 text-white" />
                  </div>

                  {/* Conteúdo */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className={`badge ${categoryColor} bg-opacity-20 text-xs`}>
                            {categories[expense.category].label}
                          </span>
                          {isPago && (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
                              ✓ Pago
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-dark">
                          {expense.description}
                        </h3>
                      </div>
                      
                      {/* Ações */}
                      <div className="flex gap-1">
                        <motion.button
                          onClick={() => handleOpenModal(expense)}
                          className="p-2 hover:bg-ocean-50 rounded-lg transition-all"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <Edit2 className="w-4 h-4 text-ocean" />
                        </motion.button>
                        <motion.button
                          onClick={() => handleDeleteExpense(expense.id)}
                          className="p-2 hover:bg-red-50 rounded-lg transition-all"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </motion.button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div></div>
                      <p className="text-xl font-bold text-ocean">
                        {formatCurrency(expense.amount)}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
                  </div>
                </div>
              );
            });
          })()}
          </div>
        </motion.div>
      )}

      {/* Modal de adicionar/editar despesa */}
      {showModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          onClick={(e) => {
            // Só fecha se clicar no overlay, não no modal
            if (e.target === e.currentTarget) {
              handleCloseModal();
            }
          }}
        >
          <div 
            className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header do modal */}
            <div className="flex items-center justify-between p-6 border-b border-sand-300">
              <h2 className="text-2xl font-bold text-dark">
                {editingExpense ? 'Editar Despesa' : 'Nova Despesa'}
              </h2>
              <button
                onClick={handleCloseModal}
                className="p-2 hover:bg-sand-200 rounded-lg transition-all"
              >
                <X className="w-5 h-5 text-dark" />
              </button>
            </div>

            {/* Formulário */}
            <form onSubmit={handleSubmit} className="p-4 md:p-6 space-y-4 overflow-y-auto">
              {/* Categoria */}
              <div>
                <label className="block text-sm font-medium text-dark-100 mb-2">
                  Categoria *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {Object.entries(categories).map(([key, { icon: Icon, label, color }]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFormData({ ...formData, category: key })}
                      className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                        formData.category === key
                          ? `${color} border-transparent text-white`
                          : 'border-sand-300 hover:border-sand-400'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-sm font-medium">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Descrição */}
              <div>
                <label className="block text-sm font-medium text-dark-100 mb-2">
                  Descrição *
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input"
                  placeholder="Ex: Passagem aérea São Paulo"
                  required
                />
              </div>

              {/* Valor e Data */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-dark-100 mb-2">
                    Valor (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="input"
                    placeholder="0.00"
                    required
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-dark-100 mb-2">
                    Data *
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="input"
                    required
                  />
                </div>
              </div>

              {/* Status do pagamento */}
              <div>
                <label className="block text-sm font-medium text-dark-100 mb-2">
                  Situação *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, status: 'pago' })}
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all font-semibold ${
                      formData.status === 'pago' 
                        ? 'border-green-500 bg-green-50 text-green-700' 
                        : 'border-sand-200 bg-sand-50 text-sand-600'
                    }`}
                  >
                    <span>✅</span> Pago
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, status: 'pendente' })}
                    className={`flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all font-semibold ${
                      formData.status === 'pendente' 
                        ? 'border-orange-500 bg-orange-50 text-orange-700' 
                        : 'border-sand-200 bg-sand-50 text-sand-600'
                    }`}
                  >
                    <span>⏳</span> Pendente
                  </button>
                </div>
              </div>

              {/* Botões */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="btn-outline flex-1"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primary flex-1">
                  {editingExpense ? 'Salvar' : 'Adicionar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl shadow-lg text-white font-semibold text-sm ${
              toast.type === 'error' ? 'bg-red-500' : 'bg-green-500'
            }`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default FinanceiroPage;

