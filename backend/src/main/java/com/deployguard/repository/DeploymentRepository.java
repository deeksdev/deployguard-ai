
package com.deployguard.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.deployguard.deployment.Deployment;

public interface DeploymentRepository extends JpaRepository<Deployment, Long> {

}
