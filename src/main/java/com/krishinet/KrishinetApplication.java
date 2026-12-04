package com.krishinet;

import com.krishinet.entity.Order;
import com.krishinet.entity.Role;
import com.krishinet.entity.User;
import com.krishinet.repository.OrderRepository;
import com.krishinet.repository.UserRepository;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;

@SpringBootApplication
public class KrishinetApplication {

	public static void main(String[] args) {
		SpringApplication.run(KrishinetApplication.class, args);
	}

	@Bean
	public CommandLineRunner startupDataSync(
			JdbcTemplate jdbcTemplate,
			UserRepository userRepository,
			OrderRepository orderRepository) {
		return args -> {
			try {
				jdbcTemplate.execute("ALTER TABLE orders MODIFY COLUMN status VARCHAR(30) NOT NULL DEFAULT 'PENDING'");
			} catch (Exception ignored) {
			}

			try {
				List<User> users = userRepository.findAll();
				for (User user : users) {
					int sum = 0;
					int count = 0;
					if (user.getRole() == Role.FARMER) {
						for (Order o : orderRepository.findByInventoryFarmerIdOrderByCreatedAtDesc(user.getId())) {
							if (o.getRating() != null) {
								sum += o.getRating();
								count++;
							}
						}
					} else if (user.getRole() == Role.CONSUMER) {
						for (Order o : orderRepository.findByConsumer(user)) {
							if (o.getFarmerRatingForConsumer() != null) {
								sum += o.getFarmerRatingForConsumer();
								count++;
							}
						}
					}
					double avg = count > 0 ? Math.round((sum * 10.0) / count) / 10.0 : 0.0;
					user.setRating(avg);
					user.setRatingCount(count);
					userRepository.save(user);
				}
			} catch (Exception ignored) {
			}
		};
	}
}
