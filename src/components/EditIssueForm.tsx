import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Camera, MapPin } from 'lucide-react';
import { storage, db } from '../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { doc, updateDoc } from 'firebase/firestore';
import { GoogleMap, Marker, useLoadScript } from '@react-google-maps/api';
import { Issue } from '../types';

const GOOGLE_MAPS_API_KEY = 'SUA_GOOGLE_MAPS_API_KEY';

const defaultCenter = {
  lat: -23.6599,
  lng: -52.6054
};

const mapContainerStyle = {
  width: '100%',
  height: '300px'
};

const libraries: ("places" | "geometry" | "drawing" | "localContext" | "visualization")[] = ["places"];

interface EditIssueFormProps {
  issue: Issue;
  onClose: () => void;
  onUpdate: () => void;
}

const EditIssueForm: React.FC<EditIssueFormProps> = ({ issue, onClose, onUpdate }) => {
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
    libraries
  });

  const [formData, setFormData] = useState({
    titulo: issue.titulo,
    descricao: issue.descricao,
    categoria: issue.categoria,
    localizacao: issue.localizacao.endereco,
  });

  const [markerPosition, setMarkerPosition] = useState({
    lat: issue.localizacao.latitude,
    lng: issue.localizacao.longitude
  });

  const [newImage, setNewImage] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState(issue.imageUrl || '');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [addressError, setAddressError] = useState('');

  const geocoderRef = useRef<google.maps.Geocoder | null>(null);
  const addressInputRef = useRef<HTMLInputElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);

  const initGeocoder = useCallback(() => {
    if (window.google && !geocoderRef.current) {
      geocoderRef.current = new window.google.maps.Geocoder();
    }
  }, []);

  useEffect(() => {
    if (isLoaded) {
      initGeocoder();
    }
  }, [isLoaded, initGeocoder]);

  useEffect(() => {
    if (isLoaded && addressInputRef.current) {
      const autocomplete = new window.google.maps.places.Autocomplete(
        addressInputRef.current,
        {
          fields: ['formatted_address', 'geometry'],
          componentRestrictions: { country: 'br' },
          types: ['address'],
        }
      );

      autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace();
        if (!place.geometry) return;
        
        const location = place.geometry.location;
        const newPosition = {
          lat: location.lat(),
          lng: location.lng()
        };
        
        setMarkerPosition(newPosition);
        setFormData(prev => ({
          ...prev,
          localizacao: place.formatted_address || '',
        }));
        setAddressError('');
        
        if (mapRef.current) {
          mapRef.current.panTo(newPosition);
          mapRef.current.setZoom(16);
        }
      });
    }
  }, [isLoaded]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setNewImage(file);
    if (file) {
      setIsUploadingImage(true);
      const storageRef = ref(storage, `denuncias/${Date.now()}_${file.name}`);
      uploadBytes(storageRef, file)
        .then((snapshot) => getDownloadURL(snapshot.ref))
        .then((url) => {
          setImageUrl(url);
          setIsUploadingImage(false);
        })
        .catch((error) => {
          console.error('Erro no upload da imagem:', error);
          setIsUploadingImage(false);
        });
    }
  };

  const handleMapClick = useCallback((e: google.maps.MapMouseEvent) => {
    if (!e.latLng) return;
    
    const newPosition = {
      lat: e.latLng.lat(),
      lng: e.latLng.lng()
    };
    
    setMarkerPosition(newPosition);
    updateAddressFromCoordinates(newPosition.lat, newPosition.lng);
    
    if (mapRef.current) {
      mapRef.current.panTo(newPosition);
    }
  }, []);

  const updateAddressFromCoordinates = async (lat: number, lng: number) => {
    if (!geocoderRef.current) {
      initGeocoder();
    }
    if (!geocoderRef.current) return;

    try {
      const response = await geocoderRef.current.geocode({ location: { lat, lng } });
      if (response.results[0]) {
        const address = response.results[0].formatted_address;
        setFormData(prev => ({ ...prev, localizacao: address }));
        setAddressError('');
      }
    } catch (error) {
      console.error('Erro ao obter endereço:', error);
      setAddressError('Erro ao obter endereço. Tente novamente.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const issueRef = doc(db, 'denuncias', issue.id);
      await updateDoc(issueRef, {
        titulo: formData.titulo,
        descricao: formData.descricao,
        categoria: formData.categoria,
        localizacao: {
          endereco: formData.localizacao,
          latitude: markerPosition.lat,
          longitude: markerPosition.lng
        },
        imageUrl: imageUrl,
        dataAtualizacao: new Date()
      });

      onUpdate();
      onClose();
    } catch (error) {
      console.error('Erro ao atualizar denúncia:', error);
      alert('Erro ao atualizar denúncia. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadError) {
    return <div>Erro ao carregar o mapa</div>;
  }

  if (!isLoaded) {
    return <div>Carregando...</div>;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
        <h2 className="text-2xl font-bold mb-6">Editar Denúncia</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">Título</label>
            <input
              type="text"
              value={formData.titulo}
              onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Categoria</label>
            <select
              value={formData.categoria}
              onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              required
            >
              <option value="">Selecione uma categoria</option>
              <option value="buraco">Buraco na Via</option>
              <option value="lixo">Lixo</option>
              <option value="iluminacao">Iluminação Pública</option>
              <option value="vazamento">Vazamento de Água</option>
              <option value="outro">Outro</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Descrição</label>
            <textarea
              value={formData.descricao}
              onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
              rows={4}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Localização</label>
            <div className="mt-1 flex rounded-md shadow-sm">
              <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500">
                <MapPin className="h-5 w-5" />
              </span>
              <input
                type="text"
                value={formData.localizacao}
                onChange={(e) => setFormData({ ...formData, localizacao: e.target.value })}
                ref={addressInputRef}
                className="flex-1 block w-full rounded-none rounded-r-md border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                placeholder="Digite o endereço ou arraste o marcador no mapa"
                required
              />
            </div>
            {addressError && (
              <p className="mt-1 text-sm text-red-600">{addressError}</p>
            )}
          </div>

          <div className="mt-4">
            <GoogleMap
              mapContainerStyle={mapContainerStyle}
              center={markerPosition}
              zoom={14}
              onClick={handleMapClick}
              onLoad={map => mapRef.current = map}
            >
              <Marker
                position={markerPosition}
                draggable={true}
                onDragEnd={(e) => {
                  if (e.latLng) {
                    const newPos = {
                      lat: e.latLng.lat(),
                      lng: e.latLng.lng()
                    };
                    setMarkerPosition(newPos);
                    updateAddressFromCoordinates(newPos.lat, newPos.lng);
                  }
                }}
              />
            </GoogleMap>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Foto (opcional)</label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
              <div className="space-y-1 text-center">
                <Camera className="mx-auto h-12 w-12 text-gray-400" />
                <div className="flex text-sm text-gray-600">
                  <label className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                    <span>Alterar foto</span>
                    <input
                      type="file"
                      className="sr-only"
                      accept="image/*"
                      onChange={handleImageChange}
                    />
                  </label>
                </div>
                {isUploadingImage && (
                  <p className="text-sm text-blue-600">Upload em andamento...</p>
                )}
                {imageUrl && (
                  <div className="mt-2">
                    <img
                      src={imageUrl}
                      alt="Pré-visualização"
                      className="max-h-48 mx-auto rounded-md"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploadingImage}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditIssueForm;