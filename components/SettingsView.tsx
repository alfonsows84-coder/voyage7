
import React, { useState } from 'react';
import { UserProfile } from '../types';
import { Icons } from '../constants';

interface SettingsViewProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
  onResetApp: () => void;
  tripCount: number;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ profile, onUpdateProfile, onResetApp, tripCount }) => {
  const [editing, setEditing] = useState(false);
  const [tempName, setTempName] = useState(profile.name);
  const [tempBio, setTempBio] = useState(profile.bio);

  const handleSave = () => {
    onUpdateProfile({ ...profile, name: tempName, bio: tempBio });
    setEditing(false);
  };

  return (
    <div className="pb-32 px-6 pt-12 animate-ios">
      <header className="mb-8">
        <h1 className="text-3xl font-black text-gray-900 tracking-tight">Ajustes</h1>
        <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest mt-1">Tu perfil en Voyages</p>
      </header>

      <section className="glass rounded-[2.5rem] p-8 mb-8 ios-shadow border-white/60 relative overflow-hidden">
        <div className="flex items-center gap-6 mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-3xl flex items-center justify-center text-white shadow-xl shadow-blue-100">
            <Icons.User className="w-10 h-10" />
          </div>
          <div>
            {editing ? (
              <input value={tempName} onChange={e => setTempName(e.target.value)} className="bg-white border rounded-lg px-2 py-1 font-black" />
            ) : (
              <h2 className="text-xl font-black text-gray-900">{profile.name}</h2>
            )}
            <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">{tripCount} Viajes</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-[9px] font-black text-gray-400 uppercase">Bio</label>
            {editing ? (
              <textarea value={tempBio} onChange={e => setTempBio(e.target.value)} className="w-full bg-white border rounded-xl p-3 text-xs" />
            ) : (
              <p className="text-sm font-medium text-gray-500 italic">{profile.bio}</p>
            )}
          </div>

          {editing ? (
            <button onClick={handleSave} className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-[10px] uppercase">Guardar Perfil</button>
          ) : (
            <button onClick={() => setEditing(true)} className="w-full bg-gray-900 text-white py-4 rounded-2xl font-black text-[10px] uppercase">Editar Datos</button>
          )}
        </div>
      </section>

      <div className="space-y-4">
        <div className="glass rounded-[2rem] p-6 border-white/60 flex items-center justify-between">
          <span className="text-sm font-bold text-gray-700">Unidad de Peso</span>
          <button onClick={() => onUpdateProfile({...profile, preferences: {...profile.preferences, weightUnit: profile.preferences.weightUnit === 'kg' ? 'lb' : 'kg'}})} className="bg-gray-100 px-4 py-2 rounded-xl text-[10px] font-black text-blue-600">
            {profile.preferences.weightUnit.toUpperCase()}
          </button>
        </div>
        <button onClick={onResetApp} className="w-full glass rounded-[2rem] p-6 border-white/60 text-red-500 font-bold text-sm text-left flex items-center gap-4">
          <Icons.Trash className="w-5 h-5" /> Borrar todos los datos
        </button>
      </div>
    </div>
  );
};
