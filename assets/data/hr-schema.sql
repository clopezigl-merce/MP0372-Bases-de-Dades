CREATE TABLE regions(region_id NUMBER PRIMARY KEY NOT NULL, region_name VARCHAR2(25));
CREATE TABLE countries(country_id CHAR(2) PRIMARY KEY NOT NULL, country_name VARCHAR2(40), region_id NUMBER);
CREATE TABLE locations(location_id NUMBER(4) PRIMARY KEY NOT NULL, street_address VARCHAR2(40), postal_code VARCHAR2(12), city VARCHAR2(30) NOT NULL, state_province VARCHAR2(25), country_id CHAR(2));
CREATE TABLE jobs(job_id VARCHAR2(10) PRIMARY KEY NOT NULL, job_title VARCHAR2(35) NOT NULL, min_salary NUMBER(6), max_salary NUMBER(6));
CREATE TABLE departments(department_id NUMBER(4) PRIMARY KEY NOT NULL, department_name VARCHAR2(30) NOT NULL, manager_id NUMBER(6), location_id NUMBER(4));
CREATE TABLE employees(employee_id NUMBER(6) PRIMARY KEY NOT NULL, first_name VARCHAR2(20), last_name VARCHAR2(25) NOT NULL, email VARCHAR2(25) NOT NULL, phone_number VARCHAR2(20), hire_date DATE NOT NULL, job_id VARCHAR2(10) NOT NULL, salary NUMBER(8,2), commission_pct NUMBER(2,2), manager_id NUMBER(6), department_id NUMBER(4));
CREATE TABLE job_history(employee_id NUMBER(6) NOT NULL, start_date DATE NOT NULL, end_date DATE NOT NULL, job_id VARCHAR2(10) NOT NULL, department_id NUMBER(4), PRIMARY KEY(employee_id,start_date));
CREATE TABLE dual(dummy VARCHAR2(1));
INSERT INTO dual VALUES('X');
