import React, { useState, useEffect } from 'react';
import { TEMPLATE_CARDS_GALLERY } from '../data/templates';
import { Sparkles, ArrowRight, Heart, ArrowLeft, Plus, Upload, Trash2, X, Image as ImageIcon } from 'lucide-react';
import { getCustomTemplates, saveCustomTemplate, deleteCustomTemplate } from '../services/shareService';
import { processUploadedImage } from '../services/imageService';

export const TemplatesView = ({ onSelectTemplate, onGoBack }) => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [customTemplates, setCustomTemplates] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTemplateTitle, setNewTemplateTitle] = useState('');
  const [newTemplateCategory, setNewTemplateCategory] = useState('Birthday');
  const [newTemplateImage, setNewTemplateImage] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    setCustomTemplates(getCustomTemplates());
  }, []);

  const categories = ['All', 'Birthday', 'Love', 'Friendship', 'Just Because', 'Thank You'];

  // Combine built-in gallery and user custom templates
  const allTemplates = [...customTemplates, ...TEMPLATE_CARDS_GALLERY];

  const filteredTemplates = selectedCategory === 'All'
    ? allTemplates
    : allTemplates.filter((tpl) => tpl.category === selectedCategory);

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessing(true);
      const processed = await processUploadedImage(file, 900, 0.88);
      setNewTemplateImage(processed.url);
      if (!newTemplateTitle) {
        setNewTemplateTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '));
      }
    } catch (err) {
      alert(err.message || 'Failed to upload template image');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveCustomTemplate = () => {
    if (!newTemplateImage) {
      alert('Please upload a template background image.');
      return;
    }

    const title = newTemplateTitle.trim() || 'My Custom Template';
    const newTpl = {
      id: 'custom_tpl_' + Date.now(),
      title,
      tagline: 'Custom Sweet Template',
      occasion: newTemplateCategory.toLowerCase().replace(/\s+/g, ''),
      category: newTemplateCategory,
      recipientName: 'Dearest One',
      senderName: 'With Love',
      message: 'Write your sweet, thoughtful message here...',
      badge: 'Custom Template',
      coverTitle: title,
      templateImage: newTemplateImage,
      isCustom: true,
      stickers: []
    };

    saveCustomTemplate(newTpl);
    setCustomTemplates(getCustomTemplates());
    setShowAddModal(false);
    setNewTemplateTitle('');
    setNewTemplateImage(null);
  };

  const handleDeleteCustom = (e, tplId) => {
    e.stopPropagation();
    if (confirm('Delete this custom template?')) {
      const updated = deleteCustomTemplate(tplId);
      setCustomTemplates(updated);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn max-w-6xl mx-auto px-2">
      {/* Category Pills & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#ebdcd0]">
        <div className="flex items-center space-x-3">
          {onGoBack && (
            <button
              onClick={onGoBack}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-[#faf4ec] hover:bg-[#fdeaea] border border-[#ebdcd0] hover:border-[#f8c8ce] text-[#6e0d25] hover:text-[#9a0002] font-bold text-xs shadow-xs transition-all active:scale-95 shrink-0"
              title="Go back"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          )}
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold font-display text-[#4a0717]">
              Card Templates
            </h2>
            <p className="text-xs text-[#883144]">
              Pick an illustrated template or add your own custom template design!
            </p>
          </div>
        </div>

        {/* Add Custom Template Action & Category Pills */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white text-xs font-bold shadow-md shadow-[#9a0002]/20 transition-all active:scale-95 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Add Template</span>
          </button>

          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-none flex-1 max-w-full">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-[#9a0002] text-white shadow-xs'
                      : 'bg-[#fffdf9] text-[#6e0d25] border border-[#ebdcd0] hover:bg-[#faf4ec]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTemplates.map((tpl) => (
          <div
            key={tpl.id}
            onClick={() => onSelectTemplate(tpl)}
            className="cream-card p-4 sm:p-5 cursor-pointer border border-[#ebdcd0] hover:border-[#9a0002] hover:shadow-2xl transition-all group flex flex-col justify-between relative"
          >
            {/* Card Preview Graphic with Real Template Image - Exact 9:16 Aspect Ratio */}
            <div className="h-[370px] sm:h-[390px] aspect-[9/16] rounded-lg bg-[#fdf2f4] border border-[#f8c8ce] relative overflow-hidden shadow-sm group-hover:scale-[1.02] transition-transform mx-auto">
              {tpl.templateImage ? (
                <img
                  src={tpl.templateImage}
                  alt={tpl.title}
                  onError={(e) => {
                    const src = e.currentTarget.src;
                    if (src.endsWith('.jpg')) {
                      e.currentTarget.src = src.replace(/\.jpg$/, '.png');
                    } else if (src.endsWith('.png')) {
                      e.currentTarget.src = src.replace(/\.png$/, '.jpg');
                    }
                  }}
                  className="w-full h-full object-fill select-none block"
                />
              ) : (
                <div className="absolute inset-0 bg-gingham-pink opacity-40 pointer-events-none" />
              )}

              {/* If Custom Template: Delete Action */}
              {tpl.isCustom && (
                <div className="absolute top-2 right-2 z-10">
                  <button
                    onClick={(e) => handleDeleteCustom(e, tpl.id)}
                    className="p-1.5 rounded-full bg-white/95 hover:bg-[#fdeaea] text-[#9a0002] shadow-sm transition-all"
                    title="Delete custom template"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Template Info & Action */}
            <div className="mt-3.5 flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-bold text-base text-[#4a0717] font-display">{tpl.title}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-[#fdeaea] font-bold text-[#9a0002] border border-[#f8c8ce] text-[10px]">
                    {tpl.badge || tpl.category}
                  </span>
                </div>
                <p className="text-xs text-[#883144] mt-0.5">{tpl.category} Greeting</p>
              </div>

              <button
                onClick={() => onSelectTemplate(tpl)}
                className="flex items-center space-x-1.5 px-4 py-2 rounded-full bg-[#9a0002] hover:bg-[#b30d1a] text-white text-xs font-bold shadow-md shadow-[#9a0002]/20 transition-all active:scale-95"
              >
                <span>Use Template</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Custom Template Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-[#fffdf9] rounded-3xl p-6 w-full max-w-md border border-[#ebdcd0] shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#ebdcd0]">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-[#9a0002]" />
                <h3 className="font-bold font-display text-lg text-[#4a0717]">
                  Add Your Own Template
                </h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-full text-[#883144] hover:bg-[#fdeaea]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#4a0717] mb-1">
                  Template Title:
                </label>
                <input
                  type="text"
                  value={newTemplateTitle}
                  onChange={(e) => setNewTemplateTitle(e.target.value)}
                  placeholder="e.g. My Gingham Ribbon Card"
                  className="w-full bg-[#faf4ec] border border-[#ebdcd0] rounded-xl px-3 py-2 text-xs text-[#4a0717] focus:outline-none focus:border-[#9a0002]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4a0717] mb-1">
                  Category:
                </label>
                <select
                  value={newTemplateCategory}
                  onChange={(e) => setNewTemplateCategory(e.target.value)}
                  className="w-full bg-[#faf4ec] border border-[#ebdcd0] rounded-xl px-3 py-2 text-xs text-[#4a0717] focus:outline-none focus:border-[#9a0002]"
                >
                  <option value="Birthday">Birthday</option>
                  <option value="Love">Love</option>
                  <option value="Friendship">Friendship</option>
                  <option value="Just Because">Just Because</option>
                  <option value="Thank You">Thank You</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#4a0717] mb-1">
                  Template Background Image:
                </label>
                <label className="cursor-pointer block">
                  <div className="border-2 border-dashed border-[#ebdcd0] hover:border-[#9a0002] rounded-2xl p-4 text-center bg-[#faf4ec] hover:bg-[#fdeaea]/40 transition-colors">
                    {newTemplateImage ? (
                      <div className="relative h-44 rounded-xl overflow-hidden">
                        <img
                          src={newTemplateImage}
                          alt="Template Preview"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-full">
                          Change Image
                        </span>
                      </div>
                    ) : (
                      <div className="py-4 flex flex-col items-center space-y-2">
                        <Upload className="w-8 h-8 text-[#9a0002]" />
                        <span className="text-xs font-bold text-[#4a0717]">
                          {isProcessing ? 'Processing image...' : 'Click to Upload Template Image'}
                        </span>
                        <span className="text-[10px] text-[#883144]">
                          PNG, JPG or WebP (vertical 9:16 recommended)
                        </span>
                      </div>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-2 rounded-xl border border-[#ebdcd0] text-xs font-bold text-[#6e0d25] hover:bg-[#faf4ec]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCustomTemplate}
                disabled={!newTemplateImage || isProcessing}
                className="flex-1 py-2 rounded-xl bg-[#9a0002] hover:bg-[#b30d1a] disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-[#9a0002]/20"
              >
                Save & Use Template
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
