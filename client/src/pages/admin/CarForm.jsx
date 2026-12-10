import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';

import { brandService, carService, settingsService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { Spinner } from '../../components/Loader.jsx';
import { assetUrl } from '../../utils/format';

const blank = {
  brand: '',
  modelName: '',
  bodyType: 'Hatchback',
  fuelType: 'Petrol',
  transmission: 'Manual',
  seatingCapacity: 5,
  manufacturingYear: new Date().getFullYear(),
  engineCapacity: '',
  mileage: '',
  power: '',
  torque: '',
  features: '',
  rentalPricePerDay: '',
  exShowroomPrice: '',
  colors: '',
  isForSale: true,
  securityDeposit: 5000,
  availabilityStatus: 'Available',
  status: 'current',
  description: '',
  isFeatured: false,
};

export default function CarForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);

  const [brands, setBrands] = useState([]);
  const [meta, setMeta] = useState(null);
  const [form, setForm] = useState(blank);
  const [files, setFiles] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([brandService.list(), settingsService.meta()])
      .then(([brandRes, metaRes]) => {
        setBrands(brandRes.data.brands || []);
        setMeta(metaRes.data.meta);
      })
      .catch((error) => toast.error(getErrorMessage(error)));
  }, []);

  useEffect(() => {
    if (!editing) return;
    carService
      .get(id)
      .then(({ data }) => {
        const car = data.car;
        setForm({
          brand: car.brand?._id || '',
          modelName: car.modelName || '',
          bodyType: car.bodyType,
          fuelType: car.fuelType,
          transmission: car.transmission,
          seatingCapacity: car.seatingCapacity,
          manufacturingYear: car.manufacturingYear,
          engineCapacity: car.engineCapacity || '',
          mileage: car.mileage || '',
          power: car.power || '',
          torque: car.torque || '',
          features: (car.features || []).join(', '),
          rentalPricePerDay: car.rentalPricePerDay,
          exShowroomPrice: car.exShowroomPrice || '',
          colors: (car.colors || []).join(', '),
          isForSale: car.isForSale !== false,
          securityDeposit: car.securityDeposit,
          availabilityStatus: car.availabilityStatus,
          status: car.status,
          description: car.description || '',
          isFeatured: car.isFeatured,
        });
        setExistingImages(car.images || []);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [editing, id]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        payload.append(key, key === 'features' ? JSON.stringify(String(value).split(',').map((item) => item.trim()).filter(Boolean)) : String(value));
      });
      if (editing) {
        payload.append('images', JSON.stringify(existingImages));
      }
      files.forEach((file) => payload.append('images', file));

      if (editing) {
        await carService.update(id, payload);
        toast.success('Car updated successfully.');
      } else {
        await carService.create(payload);
        toast.success('Car added to the fleet.');
      }
      navigate('/admin/cars');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading car details" />;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">{editing ? `Edit ${form.modelName}` : 'Add a new car'}</h2>
          <p className="dash-sub">Cars are stored in MongoDB and appear on the public fleet instantly.</p>
        </div>
        <button type="button" className="btn btn-sm btn-outline-ink" onClick={() => navigate('/admin/cars')}>
          <i className="bi bi-arrow-left" /> Back to cars
        </button>
      </div>

      <form onSubmit={submit}>
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="panel mb-4">
              <div className="panel-head">
                <h5>Car identity</h5>
              </div>
              <div className="panel-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">Brand *</label>
                    <select className="form-select" value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} required>
                      <option value="">Select brand</option>
                      {brands.map((brand) => (
                        <option key={brand._id} value={brand._id}>
                          {brand.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Model name *</label>
                    <input className="form-control" value={form.modelName} onChange={(event) => setForm({ ...form, modelName: event.target.value })} required />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Body type *</label>
                    <select className="form-select" value={form.bodyType} onChange={(event) => setForm({ ...form, bodyType: event.target.value })}>
                      {(meta?.bodyTypes || []).map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Fuel type *</label>
                    <select className="form-select" value={form.fuelType} onChange={(event) => setForm({ ...form, fuelType: event.target.value })}>
                      {(meta?.fuelTypes || []).map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Transmission *</label>
                    <select className="form-select" value={form.transmission} onChange={(event) => setForm({ ...form, transmission: event.target.value })}>
                      {(meta?.transmissions || []).map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Seating capacity *</label>
                    <input type="number" min="2" max="9" className="form-control" value={form.seatingCapacity} onChange={(event) => setForm({ ...form, seatingCapacity: event.target.value })} required />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Manufacturing year *</label>
                    <input type="number" min="1990" max="2030" className="form-control" value={form.manufacturingYear} onChange={(event) => setForm({ ...form, manufacturingYear: event.target.value })} required />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                      <option value="current">Current</option>
                      <option value="upcoming">Upcoming</option>
                      <option value="discontinued">Discontinued</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="panel mb-4">
              <div className="panel-head">
                <h5>Specifications</h5>
              </div>
              <div className="panel-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label">Engine capacity</label>
                    <input className="form-control" value={form.engineCapacity} onChange={(event) => setForm({ ...form, engineCapacity: event.target.value })} placeholder="1.2L Turbo" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Mileage / range</label>
                    <input className="form-control" value={form.mileage} onChange={(event) => setForm({ ...form, mileage: event.target.value })} placeholder="24.8 kmpl" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Power</label>
                    <input className="form-control" value={form.power} onChange={(event) => setForm({ ...form, power: event.target.value })} placeholder="118 bhp" />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label">Torque</label>
                    <input className="form-control" value={form.torque} onChange={(event) => setForm({ ...form, torque: event.target.value })} placeholder="170 Nm" />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Features (comma separated)</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      value={form.features}
                      onChange={(event) => setForm({ ...form, features: event.target.value })}
                      placeholder="Touchscreen infotainment, 6 airbags, Reverse camera"
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Description</label>
                    <textarea className="form-control" rows="4" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="panel mb-4">
              <div className="panel-head">
                <h5>Pricing & availability</h5>
              </div>
              <div className="panel-body">
                <div className="mb-3">
                  <label className="form-label">Rental price per day (₹) *</label>
                  <input type="number" min="1" className="form-control" value={form.rentalPricePerDay} onChange={(event) => setForm({ ...form, rentalPricePerDay: event.target.value })} required />
                </div>
                <div className="mb-3">
                  <label className="form-label">Ex-showroom price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={form.exShowroomPrice}
                    onChange={(event) => setForm({ ...form, exShowroomPrice: event.target.value })}
                    placeholder="Leave blank to estimate from rental price"
                  />
                  <div className="small text-muted mt-1">Used on the buy-a-car pages and shown as the starting price.</div>
                </div>
                <div className="mb-3">
                  <label className="form-label">Colours (comma separated)</label>
                  <input
                    className="form-control"
                    value={form.colors}
                    onChange={(event) => setForm({ ...form, colors: event.target.value })}
                    placeholder="Pearl White, Midnight Black"
                  />
                </div>
                <div className="form-check mb-3">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="isForSale"
                    checked={form.isForSale}
                    onChange={(event) => setForm({ ...form, isForSale: event.target.checked })}
                  />
                  <label className="form-check-label small" htmlFor="isForSale">
                    Available to buy on the sales pages
                  </label>
                </div>
                <div className="mb-3">
                  <label className="form-label">Security deposit (₹)</label>
                  <input type="number" min="0" className="form-control" value={form.securityDeposit} onChange={(event) => setForm({ ...form, securityDeposit: event.target.value })} />
                </div>
                <div className="mb-3">
                  <label className="form-label">Availability</label>
                  <select className="form-select" value={form.availabilityStatus} onChange={(event) => setForm({ ...form, availabilityStatus: event.target.value })}>
                    <option>Available</option>
                    <option>Booked</option>
                    <option>Maintenance</option>
                    <option>Discontinued</option>
                  </select>
                </div>
                <div className="form-check">
                  <input className="form-check-input" type="checkbox" id="featured" checked={form.isFeatured} onChange={(event) => setForm({ ...form, isFeatured: event.target.checked })} />
                  <label className="form-check-label small" htmlFor="featured">
                    Show on home page carousel
                  </label>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h5>Images</h5>
              </div>
              <div className="panel-body">
                <input type="file" accept="image/*" multiple className="form-control mb-3" onChange={(event) => setFiles(Array.from(event.target.files || []))} />
                <div className="small text-muted mb-2">JPG, PNG or WEBP · up to 5 MB each · 6 images max.</div>

                {existingImages.length ? (
                  <>
                    <div className="mini-label mb-2">Current images</div>
                    <div className="d-flex flex-wrap gap-2">
                      {existingImages.map((image) => (
                        <div className="position-relative" key={image}>
                          <img src={assetUrl(image)} alt="" style={{ width: 88, height: 62, objectFit: 'cover', borderRadius: 8 }} />
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-ink position-absolute top-0 end-0 p-0"
                            style={{ width: 22, height: 22, borderRadius: 6 }}
                            onClick={() => setExistingImages(existingImages.filter((item) => item !== image))}
                            aria-label="Remove image"
                          >
                            <i className="bi bi-x" style={{ fontSize: '.7rem' }} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                ) : null}

                {files.length ? (
                  <>
                    <div className="mini-label mt-3 mb-2">New uploads</div>
                    <div className="d-flex flex-wrap gap-2">
                      {files.map((file) => (
                        <img key={file.name} src={URL.createObjectURL(file)} alt="" style={{ width: 88, height: 62, objectFit: 'cover', borderRadius: 8 }} />
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="d-flex gap-2 justify-content-end mt-4">
          <button type="button" className="btn btn-outline-ink" onClick={() => navigate('/admin/cars')}>
            Cancel
          </button>
          <button type="submit" className="btn btn-gold" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Add car'}
          </button>
        </div>
      </form>
    </div>
  );
}
