import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';

import { carService, brandService } from '../../services';
import { getErrorMessage } from '../../api/axios';
import { TableSkeleton } from '../../components/Loader.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Pagination from '../../components/Pagination.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { assetUrl, inr, vehicleName } from '../../utils/format';

export default function ManageCars() {
  const [cars, setCars] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({ q: '', brand: '', status: '', availability: '' });

  const load = useCallback(() => {
    setLoading(true);
    const params = { page, limit: 12, includeDiscontinued: 'true' };
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params[key] = value;
    });

    carService
      .list(params)
      .then(({ data }) => {
        setCars(data.cars || []);
        setPages(data.pages || 1);
        setTotal(data.total || 0);
      })
      .catch((error) => toast.error(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [page, filters]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    brandService
      .list()
      .then(({ data }) => setBrands(data.brands || []))
      .catch(() => {});
  }, []);

  const changeAvailability = async (car, availabilityStatus) => {
    try {
      await carService.updateAvailability(car._id, { availabilityStatus });
      toast.success(`${car.modelName} marked ${availabilityStatus}.`);
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const remove = async (car) => {
    if (!window.confirm(`Delete ${vehicleName(car)} permanently? Cars with active bookings cannot be deleted.`)) return;
    try {
      await carService.remove(car._id);
      toast.success('Car deleted.');
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="dash-title">Cars</h2>
          <p className="dash-sub">{total} models in the catalogue · includes discontinued records</p>
        </div>
        <Link to="/admin/cars/new" className="btn btn-sm btn-gold">
          <i className="bi bi-plus-lg" /> Add new car
        </Link>
      </div>

      <div className="panel mb-3 p-3">
        <div className="row g-2">
          <div className="col-md-4">
            <input
              className="form-control form-control-sm"
              placeholder="Search model or description"
              value={filters.q}
              onChange={(event) => {
                setFilters({ ...filters, q: event.target.value });
                setPage(1);
              }}
            />
          </div>
          <div className="col-md-3">
            <select
              className="form-select form-select-sm"
              value={filters.brand}
              onChange={(event) => {
                setFilters({ ...filters, brand: event.target.value });
                setPage(1);
              }}
            >
              <option value="">All brands</option>
              {brands.map((brand) => (
                <option key={brand._id} value={brand._id}>
                  {brand.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <select
              className="form-select form-select-sm"
              value={filters.status}
              onChange={(event) => {
                setFilters({ ...filters, status: event.target.value });
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              <option value="current">Current</option>
              <option value="upcoming">Upcoming</option>
              <option value="discontinued">Discontinued</option>
            </select>
          </div>
          <div className="col-md-3">
            <select
              className="form-select form-select-sm"
              value={filters.availability}
              onChange={(event) => {
                setFilters({ ...filters, availability: event.target.value });
                setPage(1);
              }}
            >
              <option value="">Any availability</option>
              <option value="Available">Available</option>
              <option value="Booked">Booked</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Discontinued">Discontinued</option>
            </select>
          </div>
        </div>
      </div>

      <div className="panel">
        {loading ? (
          <TableSkeleton rows={8} />
        ) : cars.length ? (
          <>
            <div className="table-wrap">
              <table className="table-icb">
                <thead>
                  <tr>
                    <th>Car</th>
                    <th>Body / fuel</th>
                    <th>Price / day</th>
                    <th>Availability</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {cars.map((car) => (
                    <tr key={car._id}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <img src={assetUrl(car.images?.[0])} alt="" className="table-thumb" />
                          <div>
                            <div className="fw-semibold small">{vehicleName(car)}</div>
                            <div className="small text-muted">
                              {car.manufacturingYear} · {car.seatingCapacity} seats
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="small">
                        {car.bodyType}
                        <div className="text-muted">{car.fuelType} · {car.transmission}</div>
                      </td>
                      <td className="fw-semibold small">{inr(car.rentalPricePerDay)}</td>
                      <td>
                        <select
                          className="form-select form-select-sm"
                          style={{ minWidth: 130 }}
                          value={car.availabilityStatus}
                          onChange={(event) => changeAvailability(car, event.target.value)}
                        >
                          <option>Available</option>
                          <option>Booked</option>
                          <option>Maintenance</option>
                          <option>Discontinued</option>
                        </select>
                      </td>
                      <td>
                        <StatusBadge status={car.status} />
                      </td>
                      <td className="text-end">
                        <div className="d-flex gap-1 justify-content-end">
                          <Link to={`/cars/${car._id}`} className="btn btn-sm btn-outline-ink" title="View">
                            <i className="bi bi-eye" />
                          </Link>
                          <Link to={`/admin/cars/${car._id}/edit`} className="btn btn-sm btn-outline-ink" title="Edit">
                            <i className="bi bi-pencil" />
                          </Link>
                          <button type="button" className="btn btn-sm btn-outline-ink text-danger" title="Delete" onClick={() => remove(car)}>
                            <i className="bi bi-trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-3">
              <Pagination page={page} pages={pages} onChange={setPage} />
            </div>
          </>
        ) : (
          <EmptyState icon="bi-car-front" title="No cars match this filter" message="Adjust the filters or add a new car to the fleet." />
        )}
      </div>
    </div>
  );
}
