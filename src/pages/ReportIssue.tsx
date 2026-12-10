import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Camera, MapPin, Send, Image } from 'lucide-react';
import { storage, db, auth } from '../firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, doc, getDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { GoogleMap, Marker, useLoadScript } from '@react-google-maps/api';

const GOOGLE_MAPS_API_KEY = 'SUA_GOOGLE_MAPS_API_KEY';

const defaultCenter = {
  lat: -23.6599,
  lng: -52.6054
};

const mapContainerStyle = {
  width: '100%',
  height: '400px'
};

const mapOptions = {
  streetViewControl: false,
  mapTypeControl: true,
  fullscreenControl: true,
  zoomControl: true,
  styles: [
    {
      featureType: 'poi',
      elementType: 'labels',
      stylers: [{ visibility: 'on' }]
    }
  ]
};

const libraries: ("places" | "geometry" | "drawing" | "localContext" | "visualization")[] = ["places", "geometry"];

const ReportIssue = () => {
  const navigate = useNavigate();
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
    libraries
  });

  const [formData, setFormData] = useState({
    titulo: '',
    descricao: '',
    categoria: '',
    localizacao: '',
    imagem: null as File | null,
  });
  const [imageUrl, setImageUrl] = useState<string>('');
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [addressError, setAddressError] = useState('');

  const [markerPosition, setMarkerPosition] = useState(defaultCenter);
  const [showAddressConfirmation, setShowAddressConfirmation] = useState(false);
  
  const geocoderRef = useRef<google.maps.Geocoder | null>(null);
  const addressInputRef = useRef<HTMLInputElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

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
        setShowAddressConfirmation(true);
        setAddressError('');
        
        if (mapRef.current) {
          mapRef.current.panTo(newPosition);
          mapRef.current.setZoom(16);
        }
      });
    }
  }, [isLoaded]);

  const updateAddressFromCoordinates = useCallback(async (lat: number, lng: number) => {
    if (!geocoderRef.current) {
      initGeocoder();
    }
    if (!geocoderRef.current) return;

    try {
      const response = await geocoderRef.current.geocode({ location: { lat, lng } });
      if (response.results[0]) {
        const address = response.results[0].formatted_address;
        setFormData(prev => ({ ...prev, localizacao: address }));
        setShowAddressConfirmation(true);
        setAddressError('');
      }
    } catch (error) {
      console.error('Erro ao obter endereço:', error);
      setAddressError('Erro ao obter endereço. Tente novamente.');
    }
  }, [initGeocoder]);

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
  }, [updateAddressFromCoordinates]);

  const handleMarkerDragEnd = useCallback((e: google.maps.MapMouseEvent) => {
    if (!e.latLng) return;
    
    const newPosition = {
      lat: e.latLng.lat(),
      lng: e.latLng.lng()
    };
    
    setMarkerPosition(newPosition);
    updateAddressFromCoordinates(newPosition.lat, newPosition.lng);
  }, [updateAddressFromCoordinates]);

  const handleAddressBlur = async () => {
    const newAddress = formData.localizacao;
    if (!newAddress || newAddress.length < 5) return;

    if (!geocoderRef.current) {
      initGeocoder();
    }
    if (!geocoderRef.current) return;

    try {
      const response = await geocoderRef.current.geocode({
        address: newAddress + ', Cianorte, Paraná, Brasil',
      });
      
      if (response.results[0]?.geometry?.location) {
        const location = response.results[0].geometry.location;
        const newPosition = {
          lat: location.lat(),
          lng: location.lng()
        };
        setMarkerPosition(newPosition);
        setFormData(prev => ({
          ...prev,
          localizacao: response.results[0].formatted_address
        }));
        setShowAddressConfirmation(true);
        setAddressError('');
        
        if (mapRef.current) {
          mapRef.current.panTo(newPosition);
          mapRef.current.setZoom(16);
        }
      } else {
        setAddressError('Endereço não encontrado. Por favor, tente novamente.');
        setShowAddressConfirmation(false);
      }
    } catch (error) {
      console.error('Erro ao buscar coordenadas:', error);
      setAddressError('Erro ao buscar endereço. Tente novamente.');
      setShowAddressConfirmation(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setFormData(prev => ({ ...prev, imagem: file }));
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
    } else {
      setImageUrl('');
    }
  };

  const handleCameraClick = () => {
    if (cameraInputRef.current) {
      cameraInputRef.current.click();
    }
  };

  const handleGalleryClick = () => {
    if (galleryInputRef.current) {
      galleryInputRef.current.click();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    if (!auth.currentUser) {
      alert('Você precisa estar logado para enviar uma denúncia.');
      setIsSubmitting(false);
      return;
    }

    try {
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      const userName = userDoc.data()?.name || 'Usuário';
      const userCpf = userDoc.data()?.cpf || '';

      await addDoc(collection(db, 'denuncias'), {
        titulo: formData.titulo,
        descricao: formData.descricao,
        categoria: formData.categoria,
        localizacao: {
          endereco: formData.localizacao,
          latitude: markerPosition.lat,
          longitude: markerPosition.lng
        },
        imageUrl,
        status: 'aberto',
        dataCriacao: new Date(),
        dataAtualizacao: new Date(),
        userId: auth.currentUser.uid,
        userName: userName,
        userCpf: userCpf,
        visualizado: false,
        observacoes: []
      });

      const successDiv = document.createElement('div');
      successDiv.className = 'fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-fade-in-out';
      successDiv.textContent = 'Denúncia enviada com sucesso!';
      document.body.appendChild(successDiv);
      
      setTimeout(() => {
        successDiv.remove();
        navigate('/my-issues');
      }, 2000);

    } catch (error) {
      console.error('Erro ao enviar denúncia:', error);
      const errorDiv = document.createElement('div');
      errorDiv.className = 'fixed top-4 right-4 bg-red-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
      errorDiv.textContent = 'Erro ao enviar denúncia. Tente novamente.';
      document.body.appendChild(errorDiv);
      setTimeout(() => errorDiv.remove(), 3000);
      setIsSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
          Erro ao carregar o mapa. Por favor, tente novamente mais tarde.
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-4">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Reportar Problema</h1>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Campo Título */}
        <div>
          <label htmlFor="titulo" className="block text-sm font-medium text-gray-700 mb-1">
            Título da Denúncia *
          </label>
          <input
            type="text"
            id="titulo"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            placeholder="Ex: Buraco na Avenida Paraná"
            value={formData.titulo}
            onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
            required
          />
        </div>

        {/* Campo Categoria */}
        <div>
          <label htmlFor="categoria" className="block text-sm font-medium text-gray-700 mb-1">
            Categoria do Problema *
          </label>
          <select
            id="categoria"
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            value={formData.categoria}
            onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
            required
          >
            <option value="">Selecione uma categoria</option>
            <option value="buraco">Buraco na Via</option>
            <option value="lixo">Acúmulo de Lixo</option>
            <option value="iluminacao">Iluminação Pública</option>
            <option value="vazamento">Vazamento de Água</option>
            <option value="esgoto">Problema com Esgoto</option>
            <option value="outro">Outro</option>
          </select>
        </div>

        {/* Campo Descrição */}
        <div>
          <label htmlFor="descricao" className="block text-sm font-medium text-gray-700 mb-1">
            Descrição Detalhada *
          </label>
          <textarea
            id="descricao"
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            placeholder="Descreva o problema com detalhes (local exato, gravidade, etc.)"
            value={formData.descricao}
            onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
            required
          />
        </div>

        {/* Campo Localização */}
        <div>
          <label htmlFor="localizacao" className="block text-sm font-medium text-gray-700 mb-1">
            Localização Exata *
          </label>
          <div className="flex rounded-md shadow-sm">
            <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500">
              <MapPin className="h-5 w-5" />
            </span>
            <input
              type="text"
              id="localizacao"
              className="flex-1 block w-full rounded-none rounded-r-md border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              placeholder="Digite o endereço ou arraste o marcador no mapa"
              value={formData.localizacao}
              onChange={(e) => setFormData(prev => ({ ...prev, localizacao: e.target.value }))}
              onBlur={handleAddressBlur}
              ref={addressInputRef}
              required
            />
          </div>
          {showAddressConfirmation && (
            <div className="mt-2 p-2 bg-green-50 text-green-700 rounded-md">
              <p>Endereço confirmado: {formData.localizacao}</p>
            </div>
          )}
          {addressError && (
            <div className="mt-2 p-2 bg-red-50 text-red-700 rounded-md">
              <p>{addressError}</p>
            </div>
          )}
          <p className="mt-1 text-sm text-gray-500">
            Clique no mapa para marcar o local ou arraste o marcador para ajustar a posição
          </p>
        </div>

        {/* Mapa */}
        <div className="mt-4 rounded-md overflow-hidden border border-gray-300">
          <GoogleMap
            mapContainerStyle={mapContainerStyle}
            center={markerPosition}
            zoom={14}
            options={mapOptions}
            onLoad={map => mapRef.current = map}
            onClick={handleMapClick}
          >
            <Marker
              position={markerPosition}
              draggable={true}
              onDragEnd={handleMarkerDragEnd}
              animation={google.maps.Animation.DROP}
              icon={{
                path: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z",
                fillColor: "#FF0000",
                fillOpacity: 1,
                strokeWeight: 0,
                scale: 2,
                anchor: new google.maps.Point(12, 24),
              }}
            />
          </GoogleMap>
        </div>

        {/* Campo Foto */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Foto do Problema (Opcional)
          </label>
          <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
            <div className="space-y-1 text-center">
              <Camera className="mx-auto h-12 w-12 text-gray-400" />
              <div className="flex flex-col sm:flex-row gap-2 text-sm text-gray-600">
                <button
                  type="button"
                  onClick={handleCameraClick}
                  className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500 px-3 py-1 border border-blue-300 hover:border-blue-400"
                >
                  <Camera className="inline h-4 w-4 mr-1" />
                  Acessar Câmera
                </button>
                <button
                  type="button"
                  onClick={handleGalleryClick}
                  className="relative cursor-pointer bg-white rounded-md font-medium text-green-600 hover:text-green-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-green-500 px-3 py-1 border border-green-300 hover:border-green-400"
                >
                  <Image className="inline h-4 w-4 mr-1" />
                  Carregar Imagem
                </button>
              </div>
              
              {/* Input para câmera */}
              <input
                ref={cameraInputRef}
                type="file"
                className="sr-only"
                accept="image/*"
                capture="environment"
                onChange={handleImageChange}
              />
              
              {/* Input para galeria */}
              <input
                ref={galleryInputRef}
                type="file"
                className="sr-only"
                accept="image/*"
                onChange={handleImageChange}
              />
              
              <p className="text-xs text-gray-500">
                Use a câmera para tirar uma foto ou carregue uma imagem da galeria
              </p>
              
              {isUploadingImage && (
                <div className="flex items-center justify-center text-blue-600">
                  <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Enviando imagem...</span>
                </div>
              )}
              
              {imageUrl && (
                <div className="mt-2">
                  <img 
                    src={imageUrl} 
                    alt="Pré-visualização da denúncia" 
                    className="max-h-48 mx-auto rounded-md border border-gray-300"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl('');
                      setFormData(prev => ({ ...prev, imagem: null }));
                    }}
                    className="mt-2 text-sm text-red-600 hover:text-red-800"
                  >
                    Remover foto
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Botão de Envio */}
        <div className="pt-4">
          <button
            type="submit"
            disabled={isUploadingImage || isSubmitting}
            className="w-full flex justify-center items-center px-4 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Enviando...
              </>
            ) : (
              <>
                <Send className="h-5 w-5 mr-2" />
                Enviar Denúncia
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ReportIssue;