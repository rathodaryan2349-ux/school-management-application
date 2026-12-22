package com.school.erp.transport;

import com.school.erp.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "vehicles")
public class Vehicle extends BaseEntity {
    @Column(name = "school_id", nullable = false)
    private UUID schoolId;
    @Column(name = "registration_number", nullable = false, length = 40)
    private String registrationNumber;
    @Column(name = "vehicle_type", nullable = false, length = 40)
    private String vehicleType = "BUS";
    @Column(nullable = false)
    private int capacity = 40;
    @Column(name = "driver_name", nullable = false, length = 140)
    private String driverName;
    @Column(name = "driver_phone", nullable = false, length = 40)
    private String driverPhone;
    @Column(name = "driver_license", length = 60)
    private String driverLicense;
    @Column(name = "conductor_name", length = 140)
    private String conductorName;
    @Column(name = "conductor_phone", length = 40)
    private String conductorPhone;
    @Column(name = "insurance_expiry")
    private LocalDate insuranceExpiry;
    @Column(name = "fitness_expiry")
    private LocalDate fitnessExpiry;
    @Column(name = "gps_device_id", length = 80)
    private String gpsDeviceId;
    @Column(nullable = false, length = 30)
    private String status = "ACTIVE";

    public UUID getSchoolId() { return schoolId; }
    public void setSchoolId(UUID schoolId) { this.schoolId = schoolId; }
    public String getRegistrationNumber() { return registrationNumber; }
    public void setRegistrationNumber(String registrationNumber) { this.registrationNumber = registrationNumber; }
    public String getVehicleType() { return vehicleType; }
    public void setVehicleType(String vehicleType) { this.vehicleType = vehicleType; }
    public int getCapacity() { return capacity; }
    public void setCapacity(int capacity) { this.capacity = capacity; }
    public String getDriverName() { return driverName; }
    public void setDriverName(String driverName) { this.driverName = driverName; }
    public String getDriverPhone() { return driverPhone; }
    public void setDriverPhone(String driverPhone) { this.driverPhone = driverPhone; }
    public String getDriverLicense() { return driverLicense; }
    public void setDriverLicense(String driverLicense) { this.driverLicense = driverLicense; }
    public String getConductorName() { return conductorName; }
    public void setConductorName(String conductorName) { this.conductorName = conductorName; }
    public String getConductorPhone() { return conductorPhone; }
    public void setConductorPhone(String conductorPhone) { this.conductorPhone = conductorPhone; }
    public LocalDate getInsuranceExpiry() { return insuranceExpiry; }
    public void setInsuranceExpiry(LocalDate insuranceExpiry) { this.insuranceExpiry = insuranceExpiry; }
    public LocalDate getFitnessExpiry() { return fitnessExpiry; }
    public void setFitnessExpiry(LocalDate fitnessExpiry) { this.fitnessExpiry = fitnessExpiry; }
    public String getGpsDeviceId() { return gpsDeviceId; }
    public void setGpsDeviceId(String gpsDeviceId) { this.gpsDeviceId = gpsDeviceId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
