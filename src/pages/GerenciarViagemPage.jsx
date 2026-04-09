import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTrip } from '../contexts/TripContext';
import { Users, Trash2, Edit2, Check, X, Archive, Eye, Calendar, Plus, MapPin, Plane } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// ─── Sub-componente: tela de criação de nova viagem ───────────────────────────
const NoTripScreen = ({ trips, setCurrentTrip, createTrip }) => {
  const [form, setForm] = useState({
    name: '',
    destination: '',
    startDate: '',
    endDate: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const archivedTrips = trips.filter(t => t.status === 'archived').sort((a, b) => {
    return new Date(b.endedAt || 0) - new Date(a.endedAt || 0);
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.destination.trim()) {
      setError('Nome e destino são obrigatórios');
      setTimeout(() => setError(''), 3000);
      return;
    }
    if (form.startDate && form.endDate && form.startDate > form.endDate) {
      setError('Data de início deve ser anterior à data de fim');
      setTimeout(() => setError(''), 3000);
      return;
    }
    setLoading(true);
    const result = await createTrip({
      name: form.name.trim(),
      destination: form.destination.trim(),
      startDate: form.startDate || null,
      endDate: form.endDate || null,
    });
    if (result.success) {
      setSuccess('Viagem criada com sucesso!');
      setForm({ name: '', destination: '', startDate: '', endDate: '' });
    } else {
      setError(result.error || 'Erro ao criar viagem');
      setTimeout(() => setError(''), 4000);
    }
    setLoading(false);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-ocean to-aqua rounded-2xl p-6 text-white text-center shadow-lg"
      >
        <div className="w-16 h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4">
          <Plane className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Pronto para uma nova aventura?</h1>
        <p className="text-white text-opacity-90 text-sm">
          Crie uma nova viagem e comece a planejar seus momentos.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white border border-sand-300 rounded-xl p-6 shadow-lg"
      >
        <h2 className="text-xl font-bold text-dark mb-6 flex items-center gap-2">
          <Plus className="w-5 h-5 text-ocean" />
          Nova Viagem
        </h2>
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{error}</div>
        )}
        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-600 text-sm">{success}</div>
        )}
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-dark-50 mb-1">Nome da Viagem *</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Ex: Férias na Europa 2026"
              className="input"
              disabled={loading}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-dark-50 mb-1">Destino *</label>
            <input
              type="text"
              value={form.destination}
              onChange={e => setForm(f => ({ ...f, destination: e.target.value }))}
              placeholder="Ex: Paris, França"
              className="input"
              disabled={loading}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-dark-50 mb-1">Data de Início</label>
              <input
                type="date"
                value={form.startDate}
                onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                className="input"
                disabled={loading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-dark-50 mb-1">Data de Fim</label>
              <input
                type="date"
                value={form.endDate}
                onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
                className="input"
                disabled={loading}
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading || !form.name.trim() || !form.destination.trim()}
            className="w-full py-3 bg-ocean text-white rounded-xl hover:bg-ocean-dark font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? 'Criando...' : (<><Plus className="w-5 h-5" /> Criar Viagem</>)}
          </button>
        </form>
      </motion.div>

      {archivedTrips.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-sand-300 rounded-xl p-6 shadow-lg"
        >
          <h2 className="text-xl font-bold text-dark mb-4 flex items-center gap-2">
            <Archive className="w-5 h-5 text-purple-600" />
            Viagens Anteriores
            <span className="text-sm font-normal text-sand-500 ml-1">({archivedTrips.length})</span>
          </h2>
          <div className="space-y-3">
            {archivedTrips.map(trip => (
              <div key={trip.id} className="flex items-center justify-between p-4 bg-sand-50 border border-sand-200 rounded-lg hover:border-purple-300 transition-all">
                <div>
                  <p className="font-semibold text-dark">{trip.name}</p>
                  <p className="text-sm text-sand-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3" />
                    {trip.destination || 'Destino não informado'}
                  </p>
                </div>
                <button
                  onClick={() => setCurrentTrip(trip)}
                  className="px-3 py-1.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-all flex items-center gap-1.5 text-sm"
                >
                  <Eye className="w-4 h-4" />
                  Abrir
                </button>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
};

// ─── Componente principal ──────────────────────────────────────────────────────
const GerenciarViagemPage = () => {
  const {
    currentTrip, participants, updateTrip, addParticipant,
    removeParticipant, deleteTrip, trips, setCurrentTrip, createTrip
  } = useTrip();

  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(currentTrip?.name || '');
  const [isEditingDestination, setIsEditingDestination] = useState(false);
  const [editedDestination, setEditedDestination] = useState(currentTrip?.destination || '');
  const [isEditingDates, setIsEditingDates] = useState(false);
  const [editedDates, setEditedDates] = useState({
    startDate: currentTrip?.startDate || '',
    endDate: currentTrip?.endDate || ''
  });

  const [participantName, setParticipantName] = useState('');
  const [showAddParticipant, setShowAddParticipant] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showEndTripModal, setShowEndTripModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Sincroniza estados de edição quando currentTrip muda externamente
  useEffect(() => {
    if (currentTrip) {
      if (!isEditingName) setEditedName(currentTrip.name || '');
      if (!isEditingDestination) setEditedDestination(currentTrip.destination || '');
      if (!isEditingDates) setEditedDates({
        startDate: currentTrip.startDate || '',
        endDate: currentTrip.endDate || ''
      });
    }
  }, [currentTrip?.id, currentTrip?.name, currentTrip?.destination, currentTrip?.startDate, currentTrip?.endDate]);

  const isViewingArchived = currentTrip?.status === 'archived';

  const showFeedback = (msg, type = 'success') => {
    if (type === 'error') setError(msg);
    else setSuccess(msg);
    setTimeout(() => { setSuccess(''); setError(''); }, 3000);
  };

  if (!currentTrip) {
    return (
      <NoTripScreen
        trips={trips}
        setCurrentTrip={setCurrentTrip}
        createTrip={createTrip}
      />
    );
  }

  // ── Handlers ─────────────────────────────────────────────────────────────────

  const handleSaveName = async () => {
    if (!editedName.trim()) return;
    setLoading(true);
    const result = await updateTrip(currentTrip.id, { name: editedName.trim() });
    result.success ? showFeedback('Nome atualizado!') : showFeedback(result.error || 'Erro ao atualizar', 'error');
    setIsEditingName(false);
    setLoading(false);
  };

  const handleSaveDestination = async () => {
    if (!editedDestination.trim()) return;
    setLoading(true);
    const result = await updateTrip(currentTrip.id, { destination: editedDestination.trim() });
    result.success ? showFeedback('Destino atualizado!') : showFeedback(result.error || 'Erro ao atualizar', 'error');
    setIsEditingDestination(false);
    setLoading(false);
  };

  const handleSaveDates = async () => {
    if (editedDates.startDate && editedDates.endDate && editedDates.startDate > editedDates.endDate) {
      showFeedback('Data de início deve ser anterior à data de fim', 'error');
      return;
    }
    setLoading(true);
    const result = await updateTrip(currentTrip.id, {
      startDate: editedDates.startDate || null,
      endDate: editedDates.endDate || null
    });
    result.success ? showFeedback('Datas atualizadas!') : showFeedback(result.error || 'Erro ao atualizar', 'error');
    setIsEditingDates(false);
    setLoading(false);
  };

  const handleAddParticipant = async () => {
    if (!participantName.trim()) return;
    setLoading(true);
    const result = await addParticipant(currentTrip.id, participantName);
    if (result.success) {
      setParticipantName('');
      setShowAddParticipant(false);
      showFeedback('Participante adicionado!');
    } else {
      showFeedback(result.error || 'Erro ao adicionar', 'error');
    }
    setLoading(false);
  };

  const handleRemoveParticipant = async (participantId) => {
    setLoading(true);
    const result = await removeParticipant(participantId);
    result.success ? showFeedback('Participante removido!') : showFeedback(result.error || 'Erro ao remover', 'error');
    setLoading(false);
  };

  const handleEndTrip = async () => {
    setLoading(true);
    const result = await updateTrip(currentTrip.id, {
      status: 'archived',
      endedAt: new Date().toISOString(),
    });
    if (result.success) {
      setShowEndTripModal(false);
    } else {
      showFeedback('Erro ao encerrar viagem', 'error');
    }
    setLoading(false);
  };

  const handleDeleteTrip = async () => {
    setLoading(true);
    const result = await deleteTrip(currentTrip.id);
    if (result.success) {
      setShowDeleteModal(false);
    } else {
      showFeedback(result.error || 'Erro ao excluir viagem', 'error');
    }
    setLoading(false);
  };

  const tripParticipants = participants.filter(p => p.tripId === currentTrip.id);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">

      {/* Banner: viagem arquivada */}
      {isViewingArchived && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-purple-50 border border-purple-200 rounded-xl flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <Archive className="w-5 h-5 text-purple-600 flex-shrink-0" />
            <div>
              <p className="text-purple-700 font-semibold text-sm">Visualizando viagem arquivada</p>
              <p className="text-purple-600 text-xs">Somente leitura</p>
            </div>
          </div>
          <button
            onClick={() => {
              const active = trips.find(t => t.status !== 'archived');
              setCurrentTrip(active || null);
            }}
            className="px-3 py-1.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-all text-sm whitespace-nowrap"
          >
            {trips.find(t => t.status !== 'archived') ? 'Viagem Ativa' : 'Nova Viagem'}
          </button>
        </motion.div>
      )}

      {/* Mensagens de feedback */}
      <AnimatePresence>
        {success && (
          <motion.div key="success" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="p-4 bg-green-50 border border-green-200 rounded-xl text-green-700 text-sm">{success}</motion.div>
        )}
        {error && (
          <motion.div key="error" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">{error}</motion.div>
        )}
      </AnimatePresence>

      {/* Encerrar Viagem */}
      {!isViewingArchived && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-orange-500 to-red-500 rounded-xl p-5 shadow-lg"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Archive className="w-5 h-5" />
                Salvar e Encerrar Viagem
              </h2>
              <p className="text-orange-100 text-sm mt-1">Arquiva todos os dados e libera o app para uma nova viagem.</p>
            </div>
            <button
              onClick={() => setShowEndTripModal(true)}
              className="px-4 py-2 bg-white text-orange-600 rounded-lg hover:bg-orange-50 font-semibold transition-all text-sm whitespace-nowrap"
              disabled={loading}
            >
              Encerrar
            </button>
          </div>
        </motion.div>
      )}

      {/* Modal de confirmação de encerramento */}
      <AnimatePresence>
        {showEndTripModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center sm:items-center p-4"
            onClick={() => setShowEndTripModal(false)}
          >
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="text-center mb-6">
                <div className="w-14 h-14 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Archive className="w-7 h-7 text-orange-600" />
                </div>
                <h3 className="text-xl font-bold text-dark mb-2">Encerrar Viagem?</h3>
                <p className="text-dark-50 text-sm">A viagem <strong>"{currentTrip.name}"</strong> será arquivada e você poderá criar uma nova.</p>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShowEndTripModal(false)} className="btn-outline flex-1" disabled={loading}>Cancelar</button>
                <button onClick={handleEndTrip} disabled={loading}
                  className="flex-1 bg-orange-500 text-white px-6 py-3 rounded-xl font-medium hover:bg-orange-600 transition-all">
                  {loading ? 'Encerrando...' : 'Encerrar'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Detalhes da Viagem */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="bg-white border border-sand-300 rounded-xl p-6 shadow-lg space-y-5"
      >
        <h2 className="text-xl font-bold text-dark">Detalhes da Viagem</h2>

        {/* Nome da Viagem */}
        <div>
          <label className="block text-sm font-medium text-dark-50 mb-1.5">Nome da Viagem</label>
          {isEditingName && !isViewingArchived ? (
            <div className="flex gap-2">
              <input type="text" value={editedName} onChange={e => setEditedName(e.target.value)}
                className="input flex-1" disabled={loading} />
              <button onClick={handleSaveName} disabled={loading || !editedName.trim()}
                className="p-2 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50"><Check size={18} /></button>
              <button onClick={() => { setIsEditingName(false); setEditedName(currentTrip.name); }} disabled={loading}
                className="p-2 bg-sand-300 text-dark rounded-xl hover:bg-sand-200"><X size={18} /></button>
            </div>
          ) : (
            <div className="flex items-center justify-between px-3 py-2 bg-sand-100 rounded-lg">
              <span className="text-dark text-sm">{currentTrip.name}</span>
              {!isViewingArchived && (
                <button onClick={() => { setIsEditingName(true); setEditedName(currentTrip.name); }}
                  className="p-1.5 text-ocean hover:text-ocean-dark"><Edit2 size={16} /></button>
              )}
            </div>
          )}
        </div>

        {/* Destino */}
        <div>
          <label className="block text-sm font-medium text-dark-50 mb-1.5">Destino</label>
          {isEditingDestination && !isViewingArchived ? (
            <div className="flex gap-2">
              <input type="text" value={editedDestination} onChange={e => setEditedDestination(e.target.value)}
                className="input flex-1" disabled={loading} />
              <button onClick={handleSaveDestination} disabled={loading || !editedDestination.trim()}
                className="p-2 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50"><Check size={18} /></button>
              <button onClick={() => { setIsEditingDestination(false); setEditedDestination(currentTrip.destination); }} disabled={loading}
                className="p-2 bg-sand-300 text-dark rounded-xl hover:bg-sand-200"><X size={18} /></button>
            </div>
          ) : (
            <div className="flex items-center justify-between px-3 py-2 bg-sand-100 rounded-lg">
              <span className="text-dark text-sm">{currentTrip.destination || 'Não especificado'}</span>
              {!isViewingArchived && (
                <button onClick={() => { setIsEditingDestination(true); setEditedDestination(currentTrip.destination || ''); }}
                  className="p-1.5 text-ocean hover:text-ocean-dark"><Edit2 size={16} /></button>
              )}
            </div>
          )}
        </div>

        {/* Datas */}
        <div>
          <label className="flex items-center gap-1 text-sm font-medium text-dark-50 mb-1.5">
            <Calendar size={14} /> Datas da Viagem
          </label>
          {isEditingDates && !isViewingArchived ? (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-dark-50 mb-1">Início</label>
                  <input type="date" value={editedDates.startDate}
                    onChange={e => setEditedDates(d => ({ ...d, startDate: e.target.value }))}
                    className="input text-sm" disabled={loading} />
                </div>
                <div>
                  <label className="block text-xs text-dark-50 mb-1">Fim</label>
                  <input type="date" value={editedDates.endDate}
                    onChange={e => setEditedDates(d => ({ ...d, endDate: e.target.value }))}
                    className="input text-sm" disabled={loading} />
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={handleSaveDates} disabled={loading}
                  className="flex items-center gap-1 px-3 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 text-sm disabled:opacity-50">
                  <Check size={16} /> Salvar
                </button>
                <button onClick={() => { setIsEditingDates(false); setEditedDates({ startDate: currentTrip.startDate || '', endDate: currentTrip.endDate || '' }); }}
                  disabled={loading} className="px-3 py-2 bg-sand-300 text-dark rounded-xl hover:bg-sand-200 text-sm">
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between px-3 py-2 bg-sand-100 rounded-lg">
              <span className="text-dark text-sm">
                {currentTrip.startDate && currentTrip.endDate
                  ? `${format(new Date(currentTrip.startDate + 'T12:00:00'), "dd/MM/yyyy")} — ${format(new Date(currentTrip.endDate + 'T12:00:00'), "dd/MM/yyyy")}`
                  : 'Datas não definidas'}
              </span>
              {!isViewingArchived && (
                <button onClick={() => {
                  setIsEditingDates(true);
                  setEditedDates({ startDate: currentTrip.startDate || '', endDate: currentTrip.endDate || '' });
                }} className="p-1.5 text-ocean hover:text-ocean-dark"><Edit2 size={16} /></button>
              )}
            </div>
          )}
        </div>
      </motion.div>

      {/* Participantes Locais */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="bg-white border border-sand-300 rounded-xl p-6 shadow-lg"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold text-dark flex items-center gap-2">
            <Users className="w-5 h-5 text-ocean" />
            Participantes ({tripParticipants.length})
          </h2>
          {!isViewingArchived && (
            <button onClick={() => setShowAddParticipant(!showAddParticipant)}
              className="px-3 py-1.5 bg-ocean text-white rounded-lg hover:bg-ocean-dark flex items-center gap-1.5 text-sm">
              <Plus size={15} />
              Adicionar
            </button>
          )}
        </div>

        {/* Formulário para adicionar participante */}
        <AnimatePresence>
          {showAddParticipant && !isViewingArchived && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              className="mb-5 p-4 bg-sand-100 rounded-xl overflow-hidden"
            >
              <label className="block text-sm font-medium text-dark-50 mb-2">Nome do Participante</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={participantName}
                  onChange={e => setParticipantName(e.target.value)}
                  placeholder="Ex: Maria, João"
                  className="input flex-1"
                  disabled={loading}
                  onKeyDown={e => e.key === 'Enter' && handleAddParticipant()}
                />
                <button
                  onClick={handleAddParticipant}
                  disabled={loading || !participantName.trim()}
                  className="px-4 py-2 bg-ocean text-white rounded-xl hover:bg-ocean-dark disabled:opacity-50 text-sm"
                >
                  {loading ? '...' : 'Adicionar'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Lista de participantes */}
        {tripParticipants.length === 0 ? (
          <div className="text-center py-8 text-sand-500">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Nenhum participante cadastrado.</p>
            <p className="text-xs mt-1">Adicione participantes para registrar despesas compartilhadas.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {tripParticipants.map(p => (
              <div key={p.id} className="flex items-center gap-3 p-3 bg-sand-100 rounded-xl">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                  style={{ backgroundColor: p.color }}
                >
                  {p.name.charAt(0).toUpperCase()}
                </div>
                <span className="font-medium text-dark flex-1">{p.name}</span>
                {!isViewingArchived && (
                  <button
                    onClick={() => handleRemoveParticipant(p.id)}
                    className="ml-auto text-red-400 hover:text-red-600 transition-colors"
                    disabled={loading}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Excluir Viagem */}
      {!isViewingArchived && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-red-200 rounded-xl p-5 shadow-lg"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-red-600 text-sm">Zona de Perigo</h3>
              <p className="text-dark-50 text-xs mt-0.5">Exclui permanentemente a viagem e todos os seus dados.</p>
            </div>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="px-4 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 font-medium text-sm transition-all whitespace-nowrap"
              disabled={loading}
            >
              Excluir Viagem
            </button>
          </div>
        </motion.div>
      )}

      {/* Modal de confirmação de exclusão */}
      <AnimatePresence>
        {showDeleteModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center sm:items-center p-4"
            onClick={() => setShowDeleteModal(false)}
          >
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="text-lg font-bold text-dark mb-2">Excluir viagem?</h3>
              <p className="text-sand-500 text-sm mb-6">Todos os eventos e despesas serão apagados permanentemente. Esta ação não pode ser desfeita.</p>
              <div className="flex gap-3">
                <button onClick={() => setShowDeleteModal(false)} className="btn-outline flex-1" disabled={loading}>Cancelar</button>
                <button onClick={handleDeleteTrip} disabled={loading}
                  className="flex-1 bg-red-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-red-700 transition-all">
                  {loading ? 'Excluindo...' : 'Excluir'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default GerenciarViagemPage;
